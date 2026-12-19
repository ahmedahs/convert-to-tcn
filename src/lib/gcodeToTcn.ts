import {
  ConversionDiagnostic,
  ConversionResult,
  ConversionStats,
  DecimalPlaces,
  TcnConversionSettings,
  ToolMapping,
  ToolpathSegment,
} from '../types/cnc';

interface ArcCenter {
  cx: number;
  cy: number;
  radius: number;
}

function getHeaderParts(version: TcnConversionSettings['headerVersion']): {
  pathVer: string;
  tcnVer: string;
  isKn3713: boolean;
} {
  if (version === 'kn3713_2.7.15') {
    return { pathVer: '02.00:967:r0w0h0s2', tcnVer: '2.7.15', isKn3713: true };
  }
  if (version === '01.00_2.0.0') return { pathVer: '01.00', tcnVer: '2.0.0', isKn3713: false };
  if (version === '02.00_3.0.0') return { pathVer: '02.00', tcnVer: '3.0.0', isKn3713: false };
  return { pathVer: '01.00', tcnVer: '2.4.0', isKn3713: false };
}

function fmt(val: number, decimals: DecimalPlaces): string {
  const fixed = val.toFixed(decimals);
  // Strip trailing zeros for cleaner KN-3713 style when integer (e.g. -1.0000 -> -1)
  if (/^-0\.0+$/.test(fixed)) return '0';
  return fixed;
}

function fmtClean(val: number, decimals: DecimalPlaces): string {
  if (Math.abs(val) < 1e-6) return '0';
  const rounded = Number(val.toFixed(decimals));
  if (Object.is(rounded, -0)) return '0';
  return rounded.toString();
}

function computeCenterFromR(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r: number,
  cw: boolean
): ArcCenter | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return null;
  const absR = Math.abs(r);
  if (absR < d / 2 - 1e-4) return null;
  const clampedR = Math.max(absR, d / 2);
  const h = Math.sqrt(Math.max(0, clampedR * clampedR - (d / 2) * (d / 2)));
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const ux = -dy / d;
  const uy = dx / d;
  const useLeft = (!cw && r > 0) || (cw && r < 0);
  const sign = useLeft ? 1 : -1;
  return {
    cx: mx + sign * h * ux,
    cy: my + sign * h * uy,
    radius: clampedR,
  };
}

function arcGeometry(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  cw: boolean
): { sweep: number; startAngle: number; radius: number; midX: number; midY: number } {
  const startAngle = Math.atan2(y1 - cy, x1 - cx);
  const endAngle = Math.atan2(y2 - cy, x2 - cx);
  const radius = Math.hypot(x1 - cx, y1 - cy);
  let sweep = endAngle - startAngle;
  if (cw) {
    while (sweep >= 0) sweep -= Math.PI * 2;
  } else {
    while (sweep <= 0) sweep += Math.PI * 2;
  }
  if (Math.abs(x2 - x1) < 1e-4 && Math.abs(y2 - y1) < 1e-4) {
    sweep = cw ? -Math.PI * 2 : Math.PI * 2;
  }
  const midAngle = startAngle + sweep / 2;
  return {
    sweep,
    startAngle,
    radius,
    midX: cx + radius * Math.cos(midAngle),
    midY: cy + radius * Math.sin(midAngle),
  };
}

function stripComments(line: string): string {
  let cleaned = line.replace(/\([^)]*\)/g, ' ');
  const semiIdx = cleaned.indexOf(';');
  if (semiIdx !== -1) cleaned = cleaned.slice(0, semiIdx);
  return cleaned.trim();
}

function parseWords(cleaned: string): Map<string, number[]> {
  const map = new Map<string, number[]>();
  const regex = /([A-Za-z])\s*([+-]?(?:\d+\.?\d*|\.\d+))/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(cleaned)) !== null) {
    const letter = match[1].toUpperCase();
    const num = parseFloat(match[2]);
    if (!Number.isNaN(num)) {
      const existing = map.get(letter) || [];
      existing.push(num);
      map.set(letter, existing);
    }
  }
  return map;
}

export function mapGcodePointToTpa(
  x: number,
  y: number,
  z: number,
  settings: TcnConversionSettings
): { x: number; y: number; z: number } {
  const tx = x + settings.offsetX;
  const rawY = y + settings.offsetY;
  const ty = settings.mirrorY ? settings.panelDH - rawY : rawY;
  const tz = settings.zOrigin === 'bottom' ? z - settings.panelDS : z;
  return { x: tx, y: ty, z: tz };
}

export function parseGcodeBoundingBox(
  gcode: string
): { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number; count: number } | null {
  const lines = gcode.split(/\r?\n/);
  let curX = 0;
  let curY = 0;
  let curZ = 0;
  let absolute = true;
  let scale = 1;
  let hasCut = false;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let count = 0;

  for (const raw of lines) {
    const cleaned = stripComments(raw);
    if (!cleaned) continue;
    const words = parseWords(cleaned);
    const gs = words.get('G') || [];
    for (const g of gs) {
      if (g === 90) absolute = true;
      if (g === 91) absolute = false;
      if (g === 20) scale = 25.4;
      if (g === 21) scale = 1;
    }
    const nxRaw = words.get('X')?.[0];
    const nyRaw = words.get('Y')?.[0];
    const nzRaw = words.get('Z')?.[0];

    if (nxRaw !== undefined) curX = absolute ? nxRaw * scale : curX + nxRaw * scale;
    if (nyRaw !== undefined) curY = absolute ? nyRaw * scale : curY + nyRaw * scale;
    if (nzRaw !== undefined) curZ = absolute ? nzRaw * scale : curZ + nzRaw * scale;

    if (nxRaw !== undefined || nyRaw !== undefined) {
      const isMove = gs.some((g) => g === 1 || g === 2 || g === 3) || (curZ <= 0 && (nxRaw !== undefined || nyRaw !== undefined));
      if (isMove || !hasCut) {
        if (curX < minX) minX = curX;
        if (curX > maxX) maxX = curX;
        if (curY < minY) minY = curY;
        if (curY > maxY) maxY = curY;
        if (curZ < minZ) minZ = curZ;
        if (curZ > maxZ) maxZ = curZ;
        hasCut = true;
        count++;
      }
    }
  }

  if (!hasCut || !Number.isFinite(minX)) return null;
  return { minX, maxX, minY, maxY, minZ, maxZ, count };
}

export function convertGcodeToTcn(
  gcode: string,
  settings: TcnConversionSettings,
  tools: ToolMapping[]
): ConversionResult {
  const diagnostics: ConversionDiagnostic[] = [];
  const rawLines = gcode.split(/\r?\n/);

  const toolLookup = new Map<number, ToolMapping>();
  for (const t of tools) {
    toolLookup.set(t.artcamToolNumber, t);
  }

  let curX = 0;
  let curY = 0;
  let curZ = 25;
  let absoluteMode = true;
  let unitScale = 1;
  let detectedUnit: 'mm' | 'inch' = 'mm';
  let motionMode: 'G0' | 'G1' | 'G2' | 'G3' = 'G0';
  let activeArtcamTool = tools[0]?.artcamToolNumber ?? 1;
  let activeTpaTool = toolLookup.get(activeArtcamTool)?.tpaToolNumber ?? settings.defaultToolNumber;
  let activeSpindle = settings.defaultSpindleRpm;
  let activeFeed = settings.defaultFeedRate;
  const toolsUsedSet = new Set<number>();

  const rawSegments: ToolpathSegment[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const lineNum = i + 1;
    const rawLine = rawLines[i];
    const cleaned = stripComments(rawLine);
    if (!cleaned) continue;

    const words = parseWords(cleaned);
    const gCodes = words.get('G') || [];
    const mCodes = words.get('M') || [];

    for (const g of gCodes) {
      if (g === 20) {
        unitScale = 25.4;
        detectedUnit = 'inch';
        diagnostics.push({
          level: 'warning',
          line: lineNum,
          message: 'تم اكتشاف وحدة البوصة (G20) — جرى تحويل الإحداثيات تلقائيًا إلى المليمتر (×25.4).',
        });
      } else if (g === 21) {
        unitScale = 1;
        detectedUnit = 'mm';
      } else if (g === 90) {
        absoluteMode = true;
      } else if (g === 91) {
        absoluteMode = false;
      } else if (g === 0) {
        motionMode = 'G0';
      } else if (g === 1) {
        motionMode = 'G1';
      } else if (g === 2) {
        motionMode = 'G2';
      } else if (g === 3) {
        motionMode = 'G3';
      } else if (g === 18 || g === 19) {
        diagnostics.push({
          level: 'warning',
          line: lineNum,
          message: `مستوى العمل G${g} غير مدعوم بالكامل في المحول — يُفضّل التصدير بمستوى G17 (XY).`,
        });
      }
    }

    const tVal = words.get('T')?.[0];
    if (tVal !== undefined) {
      activeArtcamTool = Math.round(tVal);
      const mapped = toolLookup.get(activeArtcamTool);
      if (mapped) {
        activeTpaTool = mapped.tpaToolNumber;
        if (mapped.spindleRpm > 0) activeSpindle = mapped.spindleRpm;
        if (mapped.feedRate > 0) activeFeed = mapped.feedRate;
      } else {
        activeTpaTool = activeArtcamTool;
        diagnostics.push({
          level: 'info',
          line: lineNum,
          message: `الأداة T${activeArtcamTool} غير معرفة في جدول الأدوات — تم استخدام الرقم ${activeTpaTool} مباشرة كمعرف #201.`,
        });
      }
    }

    const sVal = words.get('S')?.[0];
    if (sVal !== undefined && sVal > 0) {
      activeSpindle = Math.round(sVal);
    }

    const fVal = words.get('F')?.[0];
    if (fVal !== undefined && fVal > 0) {
      activeFeed = fVal * unitScale;
    }

    for (const m of mCodes) {
      if (m === 30 || m === 2) break;
    }

    const hasX = words.has('X');
    const hasY = words.has('Y');
    const hasZ = words.has('Z');
    const hasI = words.has('I');
    const hasJ = words.has('J');
    const hasR = words.has('R');

    if (!hasX && !hasY && !hasZ && !hasI && !hasJ && !hasR) continue;

    const targetX = hasX
      ? absoluteMode
        ? words.get('X')![0] * unitScale
        : curX + words.get('X')![0] * unitScale
      : curX;
    const targetY = hasY
      ? absoluteMode
        ? words.get('Y')![0] * unitScale
        : curY + words.get('Y')![0] * unitScale
      : curY;
    const targetZ = hasZ
      ? absoluteMode
        ? words.get('Z')![0] * unitScale
        : curZ + words.get('Z')![0] * unitScale
      : curZ;

    if (
      Math.abs(targetX - curX) < 1e-5 &&
      Math.abs(targetY - curY) < 1e-5 &&
      Math.abs(targetZ - curZ) < 1e-5
    ) {
      continue;
    }

    const pStart = mapGcodePointToTpa(curX, curY, curZ, settings);
    const pEnd = mapGcodePointToTpa(targetX, targetY, targetZ, settings);

    if (motionMode === 'G0') {
      rawSegments.push({
        index: rawSegments.length,
        type: 'rapid',
        toolNumber: activeArtcamTool,
        tpaToolNumber: activeTpaTool,
        startX: curX,
        startY: curY,
        startZ: curZ,
        endX: targetX,
        endY: targetY,
        endZ: targetZ,
        tpaStartX: pStart.x,
        tpaStartY: pStart.y,
        tpaStartZ: pStart.z,
        tpaEndX: pEnd.x,
        tpaEndY: pEnd.y,
        tpaEndZ: pEnd.z,
        feedRate: activeFeed,
        spindleRpm: activeSpindle,
        sourceLine: lineNum,
        rawCommand: rawLine.trim(),
      });
    } else if (motionMode === 'G1') {
      toolsUsedSet.add(activeTpaTool);
      rawSegments.push({
        index: rawSegments.length,
        type: 'line',
        toolNumber: activeArtcamTool,
        tpaToolNumber: activeTpaTool,
        startX: curX,
        startY: curY,
        startZ: curZ,
        endX: targetX,
        endY: targetY,
        endZ: targetZ,
        tpaStartX: pStart.x,
        tpaStartY: pStart.y,
        tpaStartZ: pStart.z,
        tpaEndX: pEnd.x,
        tpaEndY: pEnd.y,
        tpaEndZ: pEnd.z,
        feedRate: activeFeed,
        spindleRpm: activeSpindle,
        sourceLine: lineNum,
        rawCommand: rawLine.trim(),
      });
    } else {
      toolsUsedSet.add(activeTpaTool);
      const cw = motionMode === 'G2';
      let center: ArcCenter | null = null;
      if (hasR) {
        center = computeCenterFromR(
          curX,
          curY,
          targetX,
          targetY,
          words.get('R')![0] * unitScale,
          cw
        );
      } else {
        const iVal = (words.get('I')?.[0] ?? 0) * unitScale;
        const jVal = (words.get('J')?.[0] ?? 0) * unitScale;
        const cx = curX + iVal;
        const cy = curY + jVal;
        center = { cx, cy, radius: Math.hypot(curX - cx, curY - cy) };
      }

      if (!center || center.radius < 1e-4) {
        diagnostics.push({
          level: 'warning',
          line: lineNum,
          message: `تعذر حساب مركز القوس في السطر ${lineNum} — تم تحويله إلى مقطع خطي.`,
        });
        rawSegments.push({
          index: rawSegments.length,
          type: 'line',
          toolNumber: activeArtcamTool,
          tpaToolNumber: activeTpaTool,
          startX: curX,
          startY: curY,
          startZ: curZ,
          endX: targetX,
          endY: targetY,
          endZ: targetZ,
          tpaStartX: pStart.x,
          tpaStartY: pStart.y,
          tpaStartZ: pStart.z,
          tpaEndX: pEnd.x,
          tpaEndY: pEnd.y,
          tpaEndZ: pEnd.z,
          feedRate: activeFeed,
          spindleRpm: activeSpindle,
          sourceLine: lineNum,
          rawCommand: rawLine.trim(),
        });
      } else if (settings.arcHandling === 'linearize') {
        const { sweep, startAngle, radius } = arcGeometry(
          curX,
          curY,
          targetX,
          targetY,
          center.cx,
          center.cy,
          cw
        );
        const tol = Math.max(0.05, settings.chordToleranceMm);
        const maxAngle = 2 * Math.acos(Math.max(-1, Math.min(1, 1 - tol / Math.max(radius, tol * 2))));
        const stepCount = Math.max(4, Math.min(120, Math.ceil(Math.abs(sweep) / Math.max(maxAngle, 0.05))));

        let px = curX;
        let py = curY;
        let pz = curZ;
        for (let s = 1; s <= stepCount; s++) {
          const frac = s / stepCount;
          const ang = startAngle + sweep * frac;
          const nx = s === stepCount ? targetX : center.cx + radius * Math.cos(ang);
          const ny = s === stepCount ? targetY : center.cy + radius * Math.sin(ang);
          const nz = curZ + (targetZ - curZ) * frac;
          const ps = mapGcodePointToTpa(px, py, pz, settings);
          const pe = mapGcodePointToTpa(nx, ny, nz, settings);
          rawSegments.push({
            index: rawSegments.length,
            type: 'line',
            toolNumber: activeArtcamTool,
            tpaToolNumber: activeTpaTool,
            startX: px,
            startY: py,
            startZ: pz,
            endX: nx,
            endY: ny,
            endZ: nz,
            tpaStartX: ps.x,
            tpaStartY: ps.y,
            tpaStartZ: ps.z,
            tpaEndX: pe.x,
            tpaEndY: pe.y,
            tpaEndZ: pe.z,
            feedRate: activeFeed,
            spindleRpm: activeSpindle,
            sourceLine: lineNum,
            rawCommand: rawLine.trim(),
          });
          px = nx;
          py = ny;
          pz = nz;
        }
      } else {
        const pCenter = mapGcodePointToTpa(center.cx, center.cy, curZ, settings);
        rawSegments.push({
          index: rawSegments.length,
          type: cw ? 'arc_cw' : 'arc_ccw',
          toolNumber: activeArtcamTool,
          tpaToolNumber: activeTpaTool,
          startX: curX,
          startY: curY,
          startZ: curZ,
          endX: targetX,
          endY: targetY,
          endZ: targetZ,
          centerX: center.cx,
          centerY: center.cy,
          radius: center.radius,
          tpaStartX: pStart.x,
          tpaStartY: pStart.y,
          tpaStartZ: pStart.z,
          tpaEndX: pEnd.x,
          tpaEndY: pEnd.y,
          tpaEndZ: pEnd.z,
          tpaCenterX: pCenter.x,
          tpaCenterY: pCenter.y,
          feedRate: activeFeed,
          spindleRpm: activeSpindle,
          sourceLine: lineNum,
          rawCommand: rawLine.trim(),
        });
      }
    }

    curX = targetX;
    curY = targetY;
    curZ = targetZ;
  }

  // Optional drill detection
  const finalSegments: ToolpathSegment[] = [];
  for (let i = 0; i < rawSegments.length; i++) {
    const seg = rawSegments[i];
    const next = rawSegments[i + 1];
    const isVerticalPlunge =
      seg.type === 'line' &&
      Math.hypot(seg.endX - seg.startX, seg.endY - seg.startY) <= settings.drillDiameterTolerance &&
      seg.tpaEndZ < 0 &&
      seg.tpaEndZ < seg.tpaStartZ;
    const isImmediateRetract =
      next &&
      next.type === 'rapid' &&
      Math.hypot(next.endX - seg.endX, next.endY - seg.endY) <= settings.drillDiameterTolerance &&
      next.tpaEndZ > 0;

    if (settings.detectDrills && isVerticalPlunge && isImmediateRetract) {
      finalSegments.push({
        ...seg,
        index: finalSegments.length,
        type: 'drill',
      });
      i++;
    } else {
      finalSegments.push({
        ...seg,
        index: finalSegments.length,
      });
    }
  }

  // Statistics & bounds
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let rapidCount = 0;
  let lineCount = 0;
  let arcCount = 0;
  let drillCount = 0;
  let totalCutDistanceMm = 0;
  let totalRapidDistanceMm = 0;

  for (const s of finalSegments) {
    if (s.type === 'rapid') {
      rapidCount++;
      totalRapidDistanceMm += Math.hypot(s.tpaEndX - s.tpaStartX, s.tpaEndY - s.tpaStartY, s.tpaEndZ - s.tpaStartZ);
      continue;
    }

    if (s.type === 'line') lineCount++;
    if (s.type === 'arc_cw' || s.type === 'arc_ccw') arcCount++;
    if (s.type === 'drill') drillCount++;

    minX = Math.min(minX, s.tpaStartX, s.tpaEndX);
    maxX = Math.max(maxX, s.tpaStartX, s.tpaEndX);
    minY = Math.min(minY, s.tpaStartY, s.tpaEndY);
    maxY = Math.max(maxY, s.tpaStartY, s.tpaEndY);
    minZ = Math.min(minZ, s.tpaStartZ, s.tpaEndZ);
    maxZ = Math.max(maxZ, s.tpaStartZ, s.tpaEndZ);

    if (s.type === 'arc_cw' || s.type === 'arc_ccw') {
      if (s.tpaCenterX !== undefined && s.tpaCenterY !== undefined) {
        const effectiveCw = settings.mirrorY ? s.type === 'arc_ccw' : s.type === 'arc_cw';
        const { sweep, radius } = arcGeometry(
          s.tpaStartX,
          s.tpaStartY,
          s.tpaEndX,
          s.tpaEndY,
          s.tpaCenterX,
          s.tpaCenterY,
          effectiveCw
        );
        totalCutDistanceMm += Math.abs(sweep) * radius;
      }
    } else if (s.type === 'drill') {
      totalCutDistanceMm += Math.abs(s.tpaEndZ - Math.min(0, s.tpaStartZ));
    } else {
      totalCutDistanceMm += Math.hypot(s.tpaEndX - s.tpaStartX, s.tpaEndY - s.tpaStartY, s.tpaEndZ - s.tpaStartZ);
    }
  }

  const hasCuts = lineCount + arcCount + drillCount > 0;
  const stats: ConversionStats = {
    totalSegments: finalSegments.length,
    rapidCount,
    lineCount,
    arcCount,
    drillCount,
    toolsUsed: Array.from(toolsUsedSet).sort((a, b) => a - b),
    minX: hasCuts ? minX : 0,
    maxX: hasCuts ? maxX : 0,
    minY: hasCuts ? minY : 0,
    maxY: hasCuts ? maxY : 0,
    minZ: hasCuts ? minZ : 0,
    maxZ: hasCuts ? maxZ : 0,
    totalCutDistanceMm,
    totalRapidDistanceMm,
    detectedUnit,
    isEmpty: !hasCuts,
  };

  if (hasCuts) {
    if (minX < -0.05 || minY < -0.05) {
      diagnostics.push({
        level: 'error',
        message: `إحداثيات سالبة خارج حدود اللوح (X: ${fmt(minX, 2)}، Y: ${fmt(minY, 2)} مم). اضغط «ضبط تلقائي» أو عدّل الإزاحة.`,
      });
    }
    if (maxX > settings.panelDL + 0.05 || maxY > settings.panelDH + 0.05) {
      diagnostics.push({
        level: 'error',
        message: `المسار يتجاوز أبعاد اللوح DL×DH (${settings.panelDL}×${settings.panelDH} مم). أقصى إحداثي فعلي: (${fmt(maxX, 2)}, ${fmt(maxY, 2)}) مم.`,
      });
    }
    if (Math.abs(minZ) > settings.panelDS + 0.5 && minZ < 0) {
      diagnostics.push({
        level: 'warning',
        message: `عمق القطع (${fmt(minZ, 2)} مم) أكبر من سُمك اللوح DS (${settings.panelDS} مم) — تأكد من وجود لوح سبوّرد لحماية الطاولة.`,
      });
    }
    if (minZ >= 0) {
      diagnostics.push({
        level: 'warning',
        message: `لم يُكتشف عمق قطع سالب (أدنى Z = ${fmt(minZ, 2)} مم). إذا كان مرجع Z في ArtCAM أسفل اللوح فغيّر خيار مرجع Z إلى "قاعدة اللوح".`,
      });
    }
  } else {
    diagnostics.push({
      level: 'info',
      message: 'لا توجد حركات قطع (G1 / G2 / G3) في النص المدخل بعد.',
    });
  }

  // Generate TPA .tcn output calibrated to the exact KDT KN-3713 2.7.15 format
  const { pathVer, tcnVer, isKn3713 } = getHeaderParts(settings.headerVersion);
  const dec = settings.decimals;
  const codeTag = settings.encoding === 'utf16le' ? 'unicode' : 'ansi';
  const out: string[] = [];

  if (isKn3713) {
    out.push(`TPA\\ALBATROS\\EDICAD\\${pathVer}`);
    out.push(`::SIDE=${settings.workSide};`);
    out.push(`::UNm DL=${fmtClean(settings.panelDL, 2)} DH=${fmtClean(settings.panelDH, 2)} DS=${fmtClean(settings.panelDS, 2)}`);
    out.push(`'tcn version=${tcnVer}`);
    out.push(`'code=${codeTag}`);
    out.push('EXE{');
    for (let k = 0; k <= 4; k++) out.push(`#${k}=0`);
    out.push('}EXE');
    out.push('OFFS{');
    for (let k = 0; k <= 7; k++) out.push(`#${k}=0|0`);
    out.push('}OFFS');
    out.push('VARV{');
    for (let k = 0; k <= 7; k++) out.push(`#${k}=0|0`);
    out.push('}VARV');
    out.push('VAR{');
    out.push('}VAR');
    out.push('SPEC{');
    out.push('}SPEC');
    out.push('INFO{');
    out.push('}INFO');
    out.push('OPTI{');
    out.push(':: OPTTOOL=%;0 OPTX=%;0 OPTY=%;0 OPT7=%;0');
    out.push('}OPTI');
    out.push('LINK{');
    out.push('}LINK');
    out.push(`SIDE#${settings.workSide}{`);
    out.push(`$=Main`);
  } else {
    out.push(`TPA\\ALBATROS\\EDICAD\\${pathVer}`);
    out.push(`$=${settings.programComment || 'ArtCAM to KDT TPA Program'}`);
    out.push(`w#0 h#0 s#0 tcn version=${tcnVer} \`code=${codeTag}`);
    out.push(
      `::DL=${fmt(settings.panelDL, 2)} DH=${fmt(settings.panelDH, 2)} DS=${fmt(settings.panelDS, 2)}`
    );
    if (settings.includeSafeHeaderVars) {
      out.push('VAR{');
      out.push(`$=Panel Thickness DS=${fmt(settings.panelDS, 2)}`);
      out.push('}VAR');
    }
    out.push(`SIDE#${settings.workSide}{`);
    out.push(
      `$=Converted from ArtCAM ISO | Unit: mm | Origin Z: ${settings.zOrigin === 'top' ? 'Top' : 'Bottom'}${
        settings.mirrorY ? ' | Y-Mirrored' : ''
      }`
    );
  }

  let contourOpen = false;
  let lastTpaTool = -1;
  let lastZ = settings.panelDS;
  let opCounter = 0;
  const wf = isKn3713 ? 'WF=1  ' : '';

  for (let i = 0; i < finalSegments.length; i++) {
    const seg = finalSegments[i];

    if (seg.type === 'rapid') {
      if (
        seg.tpaEndZ > 0.1 ||
        Math.hypot(seg.tpaEndX - seg.tpaStartX, seg.tpaEndY - seg.tpaStartY) > 0.5
      ) {
        contourOpen = false;
      }
      lastZ = seg.tpaEndZ;
      continue;
    }

    const mappedTool = tools.find((t) => t.tpaToolNumber === seg.tpaToolNumber);
    const feedOut = settings.feedInMetersPerMin
      ? Math.max(0.1, seg.feedRate / 1000)
      : seg.feedRate;

    if (seg.type === 'drill') {
      opCounter++;
      contourOpen = false;
      const drillDiam = mappedTool?.diameter ?? 5;
      const drillDepth = Math.abs(Math.min(0, seg.tpaEndZ));
      const speedPart = settings.includeSpeedOverrides
        ? ` #2002=${seg.spindleRpm} #2005=${fmtClean(feedOut, 2)}`
        : '';
      out.push(
        `W#81{ ::WTp ${wf}#8015=0 #1=${fmtClean(seg.tpaEndX, dec)} #2=${fmtClean(
          seg.tpaEndY,
          dec
        )} #3=-${fmtClean(drillDepth, dec)} #201=${seg.tpaToolNumber} #1002=${fmtClean(
          drillDiam,
          2
        )} #1001=${settings.operationIndex || opCounter}${speedPart} }W`
      );
      lastTpaTool = seg.tpaToolNumber;
      lastZ = 0;
      continue;
    }

    // Start new milling contour with W#89 technology header
    if (!contourOpen || lastTpaTool !== seg.tpaToolNumber) {
      opCounter++;
      // If the very next segment is a pure vertical plunge into material, start W#89 directly at that cutting depth
      const isPurePlungeNow =
        Math.hypot(seg.tpaEndX - seg.tpaStartX, seg.tpaEndY - seg.tpaStartY) < 0.001 &&
        seg.tpaEndZ < seg.tpaStartZ;
      const entryZ = isPurePlungeNow ? seg.tpaEndZ : seg.tpaStartZ <= 0 ? seg.tpaStartZ : 0;
      const compCode = mappedTool?.compensationCode ?? settings.compensationCode;
      const speedPart = settings.includeSpeedOverrides
        ? ` #2005=${fmtClean(feedOut, 2)} #2002=${seg.spindleRpm}`
        : '';

      if (settings.includeEntryW89) {
        if (isKn3713) {
          out.push(
            `W#89{ ::WTs WF=1  #8015=0 #1=${fmtClean(seg.tpaStartX, dec)} #2=${fmtClean(
              seg.tpaStartY,
              dec
            )} #3=${fmtClean(entryZ, dec)} #52=0 #54=0 #201=${seg.tpaToolNumber} #203=${compCode} #204=1 #205=${
              settings.technologyCode
            } #1001=${settings.operationIndex}${speedPart} #8101=0 #8096=0 #8095=0 #8094=0 #50=0 #37=0 #40=0 #39=0 #46=0 #8135=0 #8136=0 #38=0 #8180=0 #8181=0 #8128=0 #8185=0 #8186=0 #8129=0 }W`
          );
        } else {
          out.push(
            `W#89{ ::WTs #1=${fmtClean(seg.tpaStartX, dec)} #2=${fmtClean(
              seg.tpaStartY,
              dec
            )} #3=${fmtClean(entryZ, dec)} #8015=0 #201=${seg.tpaToolNumber} #203=${compCode} #205=${
              settings.technologyCode
            } #1001=${opCounter} #2005=${fmtClean(feedOut, 2)} #2002=${seg.spindleRpm} }W`
          );
        }
      }
      contourOpen = true;
      lastTpaTool = seg.tpaToolNumber;
      lastZ = entryZ;

      // Skip emitting a redundant zero-XY W#2201 if W#89 already plunged straight to entryZ
      if (isPurePlungeNow && settings.includeEntryW89) {
        continue;
      }
    }

    if (seg.type === 'line') {
      const isPurePlunge =
        Math.hypot(seg.tpaEndX - seg.tpaStartX, seg.tpaEndY - seg.tpaStartY) < 0.001 &&
        Math.abs(seg.tpaEndZ - lastZ) > 0.001;
      const feedPart = isPurePlunge && settings.includeSpeedOverrides ? ` #2005=${fmtClean(feedOut, 2)}` : '';
      out.push(
        `W#2201{ ::WTl ${wf}#8015=0 #1=${fmtClean(seg.tpaEndX, dec)} #2=${fmtClean(
          seg.tpaEndY,
          dec
        )} #3=${fmtClean(seg.tpaEndZ, dec)}${feedPart} }W`
      );
    } else if (seg.type === 'arc_cw' || seg.type === 'arc_ccw') {
      const effectiveCw = settings.mirrorY ? seg.type === 'arc_ccw' : seg.type === 'arc_cw';
      const cx = seg.tpaCenterX ?? seg.tpaStartX;
      const cy = seg.tpaCenterY ?? seg.tpaStartY;
      const geom = arcGeometry(
        seg.tpaStartX,
        seg.tpaStartY,
        seg.tpaEndX,
        seg.tpaEndY,
        cx,
        cy,
        effectiveCw
      );

      if (settings.arcHandling === 'w2146_3pt') {
        // Matches exact KDT KN-3713 v2.7.15 W#2146 3-point arc syntax from user's TpaCAD sample
        // (#8020/#8021 = endpoint X/Y, #8023/#8024 = intermediate midpoint X/Y on arc)
        out.push(
          `W#2146{ ::WTa ${wf}#8020=${fmtClean(seg.tpaEndX, dec)} #8021=${fmtClean(
            seg.tpaEndY,
            dec
          )} #8023=${fmtClean(geom.midX, dec)} #8024=${fmtClean(geom.midY, dec)} }W`
        );
      } else {
        out.push(
          `W#2101{ ::WTa ${wf}#1=${fmtClean(seg.tpaEndX, dec)} #2=${fmtClean(
            seg.tpaEndY,
            dec
          )} #3=${fmtClean(seg.tpaEndZ, dec)} #31=${fmtClean(cx, dec)} #32=${fmtClean(
            cy,
            dec
          )} #34=${fmtClean(geom.radius, dec)} #8015=0 #2001=${effectiveCw ? 1 : 0} }W`
        );
      }
    }

    lastZ = seg.tpaEndZ;
  }

  out.push('}SIDE');

  if (isKn3713) {
    const emptySides: Array<[string, string]> = [
      ['1', 'Up'],
      ['3', 'Front'],
      ['4', 'Tail'],
      ['5', 'Back'],
      ['6', 'Head'],
    ];
    for (const [sideNum, sideLabel] of emptySides) {
      if (sideNum === settings.workSide) continue;
      out.push(`SIDE#${sideNum}{`);
      out.push(`$=${sideLabel}`);
      out.push('}SIDE');
    }
  }

  return {
    tcnCode: out.join('\r\n'),
    segments: finalSegments,
    diagnostics,
    stats,
  };
}
