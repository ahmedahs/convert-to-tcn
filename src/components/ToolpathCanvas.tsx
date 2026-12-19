import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { ToolpathSegment } from '../types/cnc';

interface ToolpathCanvasProps {
  segments: ToolpathSegment[];
  panelDL: number;
  panelDH: number;
  mirrorY: boolean;
}

const TOOL_COLORS = ['#C84B18', '#0284C7', '#059669', '#7C3AED', '#B45309', '#BE123C'];

function getToolColor(tpaTool: number, toolsList: number[]): string {
  const idx = toolsList.indexOf(tpaTool);
  if (idx === -1) return TOOL_COLORS[0];
  return TOOL_COLORS[idx % TOOL_COLORS.length];
}

export const ToolpathCanvas: React.FC<ToolpathCanvasProps> = ({
  segments,
  panelDL,
  panelDH,
  mirrorY,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [showRapids, setShowRapids] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showDrills, setShowDrills] = useState(true);
  const [progress, setProgress] = useState(100);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hoverCoord, setHoverCoord] = useState<{ x: number; y: number } | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 760, height: 390 });

  const toolsUsed = useMemo(() => {
    const s = new Set<number>();
    segments.forEach((seg) => {
      if (seg.type !== 'rapid') s.add(seg.tpaToolNumber);
    });
    return Array.from(s).sort((a, b) => a - b);
  }, [segments]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, Math.floor(entry.contentRect.width));
        const h = Math.max(320, Math.min(440, Math.floor(w * 0.5)));
        setContainerSize({ width: w, height: h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = performance.now();
    const step = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setProgress((prev) => {
        const next = prev + dt * 28; // ~3.5s full pass
        if (next >= 100) {
          setIsPlaying(false);
          return 100;
        }
        return next;
      });
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Precompute transform between TPA world mm and canvas pixels
  const viewTransform = useMemo(() => {
    const safeDL = Math.max(50, panelDL);
    const safeDH = Math.max(50, panelDH);

    let minX = 0;
    let maxX = safeDL;
    let minY = 0;
    let maxY = safeDH;

    for (const s of segments) {
      if (s.type === 'rapid') continue;
      minX = Math.min(minX, s.tpaStartX, s.tpaEndX);
      maxX = Math.max(maxX, s.tpaStartX, s.tpaEndX);
      minY = Math.min(minY, s.tpaStartY, s.tpaEndY);
      maxY = Math.max(maxY, s.tpaStartY, s.tpaEndY);
    }

    const padPx = 46;
    const drawW = Math.max(40, containerSize.width - padPx * 2);
    const drawH = Math.max(40, containerSize.height - padPx * 2);
    const worldW = Math.max(10, maxX - minX);
    const worldH = Math.max(10, maxY - minY);
    const scale = Math.min(drawW / worldW, drawH / worldH);

    const renderedW = worldW * scale;
    const renderedH = worldH * scale;
    const offsetX = (containerSize.width - renderedW) / 2 - minX * scale;
    const offsetY = (containerSize.height + renderedH) / 2 + minY * scale;

    return {
      scale,
      offsetX,
      offsetY,
      toScreenX: (wx: number) => offsetX + wx * scale,
      toScreenY: (wy: number) => offsetY - wy * scale,
      toWorldX: (sx: number) => (sx - offsetX) / scale,
      toWorldY: (sy: number) => (offsetY - sy) / scale,
    };
  }, [segments, panelDL, panelDH, containerSize]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = containerSize.width * dpr;
    canvas.height = containerSize.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background drafting surface
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, containerSize.width, containerSize.height);

    const { toScreenX, toScreenY, scale } = viewTransform;

    // Optional grid
    if (showGrid) {
      const targetPx = 56;
      const rawStep = targetPx / scale;
      const mag = Math.pow(10, Math.floor(Math.log10(Math.max(rawStep, 1))));
      const candidates = [1, 2, 5, 10];
      const step = candidates.map((c) => c * mag).find((v) => v >= rawStep) || 100;

      ctx.strokeStyle = '#E6ECF2';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = 0; gx <= panelDL; gx += step) {
        const sx = Math.round(toScreenX(gx)) + 0.5;
        ctx.moveTo(sx, toScreenY(0));
        ctx.lineTo(sx, toScreenY(panelDH));
      }
      for (let gy = 0; gy <= panelDH; gy += step) {
        const sy = Math.round(toScreenY(gy)) + 0.5;
        ctx.moveTo(toScreenX(0), sy);
        ctx.lineTo(toScreenX(panelDL), sy);
      }
      ctx.stroke();
    }

    // Panel workpiece outline (DL x DH)
    const pLeft = toScreenX(0);
    const pRight = toScreenX(panelDL);
    const pBottom = toScreenY(0);
    const pTop = toScreenY(panelDH);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(pLeft, pTop, pRight - pLeft, pBottom - pTop);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pLeft, pTop, pRight - pLeft, pBottom - pTop);

    // Dimension labels
    ctx.fillStyle = '#475569';
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`DL = ${panelDL} mm`, (pLeft + pRight) / 2, pBottom + 18);

    ctx.save();
    ctx.translate(pLeft - 14, (pTop + pBottom) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`DH = ${panelDH} mm`, 0, 0);
    ctx.restore();

    // Origin marker (0,0)
    const ox = toScreenX(0);
    const oy = toScreenY(0);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ox - 6, oy);
    ctx.lineTo(ox + 18, oy);
    ctx.moveTo(ox, oy + 6);
    ctx.lineTo(ox, oy - 18);
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'left';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillText('(0,0)', ox + 6, oy - 6);

    // Draw segments up to playback progress
    const maxIdx = Math.ceil((progress / 100) * segments.length);
    const visible = segments.slice(0, maxIdx);

    // First draw rapid moves behind cuts
    if (showRapids) {
      ctx.save();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (const s of visible) {
        if (s.type !== 'rapid') continue;
        ctx.moveTo(toScreenX(s.tpaStartX), toScreenY(s.tpaStartY));
        ctx.lineTo(toScreenX(s.tpaEndX), toScreenY(s.tpaEndY));
      }
      ctx.stroke();
      ctx.restore();
    }

    // Draw cuts and arcs
    for (const s of visible) {
      if (s.type === 'rapid' || s.type === 'drill') continue;
      const color = getToolColor(s.tpaToolNumber, toolsUsed);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();

      if (s.type === 'line') {
        ctx.moveTo(toScreenX(s.tpaStartX), toScreenY(s.tpaStartY));
        ctx.lineTo(toScreenX(s.tpaEndX), toScreenY(s.tpaEndY));
      } else if (
        (s.type === 'arc_cw' || s.type === 'arc_ccw') &&
        s.tpaCenterX !== undefined &&
        s.tpaCenterY !== undefined
      ) {
        const cx = toScreenX(s.tpaCenterX);
        const cy = toScreenY(s.tpaCenterY);
        const r = (s.radius ?? Math.hypot(s.tpaStartX - s.tpaCenterX, s.tpaStartY - s.tpaCenterY)) * scale;
        const startAng = Math.atan2(toScreenY(s.tpaStartY) - cy, toScreenX(s.tpaStartX) - cx);
        const endAng = Math.atan2(toScreenY(s.tpaEndY) - cy, toScreenX(s.tpaEndX) - cx);
        // Canvas Y is inverted compared to Cartesian Y
        const effectiveCw = mirrorY ? s.type === 'arc_ccw' : s.type === 'arc_cw';
        ctx.arc(cx, cy, r, startAng, endAng, !effectiveCw);
      }
      ctx.stroke();
    }

    // Draw drills (W#81)
    if (showDrills) {
      for (const s of visible) {
        if (s.type !== 'drill') continue;
        const dx = toScreenX(s.tpaEndX);
        const dy = toScreenY(s.tpaEndY);
        const color = getToolColor(s.tpaToolNumber, toolsUsed);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dx, dy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(dx - 9, dy);
        ctx.lineTo(dx + 9, dy);
        ctx.moveTo(dx, dy - 9);
        ctx.lineTo(dx, dy + 9);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Active spindle head marker during playback
    const lastSeg = visible[visible.length - 1];
    if (lastSeg && progress < 100) {
      const hx = toScreenX(lastSeg.tpaEndX);
      const hy = toScreenY(lastSeg.tpaEndY);
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(hx, hy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }, [segments, panelDL, panelDH, mirrorY, showRapids, showGrid, showDrills, progress, viewTransform, containerSize, toolsUsed]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    setHoverCoord({
      x: viewTransform.toWorldX(sx),
      y: viewTransform.toWorldY(sy),
    });
  };

  const handleTogglePlay = () => {
    if (progress >= 100) {
      setProgress(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  return (
    <div className="rounded-lg border border-[#DCE2E8] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-[#DCE2E8] bg-[#F8FAFC]">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-semibold text-slate-900">معاينة مسار الأداة (TPA 2D)</span>
          {hoverCoord && (
            <span className="font-mono text-slate-500 tabular-nums" dir="ltr">
              X {hoverCoord.x.toFixed(1)} · Y {hoverCoord.y.toFixed(1)} mm
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600 select-none">
            <input
              type="checkbox"
              checked={showRapids}
              onChange={(e) => setShowRapids(e.target.checked)}
              className="accent-[#C84B18]"
            />
            مسارات سريعة G0
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600 select-none">
            <input
              type="checkbox"
              checked={showDrills}
              onChange={(e) => setShowDrills(e.target.checked)}
              className="accent-[#C84B18]"
            />
            نقاط الحفر W#81
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600 select-none">
            <input
              type="checkbox"
              checked={showGrid}
              onChange={(e) => setShowGrid(e.target.checked)}
              className="accent-[#C84B18]"
            />
            الشبكة
          </label>
        </div>
      </div>

      <div ref={containerRef} className="w-full relative bg-[#F8FAFC]" dir="ltr">
        <canvas
          ref={canvasRef}
          style={{ width: containerSize.width, height: containerSize.height, display: 'block' }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverCoord(null)}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 border-t border-[#DCE2E8] bg-white">
        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#DCE2E8] text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
            aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل المحاكاة'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setProgress(100);
            }}
            className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#DCE2E8] text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
            aria-label="إظهار المسار كاملًا"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(progress)}
            onChange={(e) => {
              setIsPlaying(false);
              setProgress(Number(e.target.value));
            }}
            className="flex-1 accent-[#C84B18] cursor-pointer"
            aria-label="التحكم في تقدم مسار الأداة"
          />
          <span className="text-xs font-mono text-slate-500 tabular-nums w-10 text-left shrink-0" dir="ltr">
            {Math.round(progress)}%
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          {toolsUsed.map((tpaTool) => (
            <span key={tpaTool} className="inline-flex items-center gap-1.5 font-mono tabular-nums" dir="ltr">
              <span
                className="w-3 h-0.5 inline-block rounded-full"
                style={{ backgroundColor: getToolColor(tpaTool, toolsUsed) }}
              />
              #201={tpaTool}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
