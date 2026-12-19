import { FileEncodingMode, PostProcessorConfig, ToolMapping } from '../types/cnc';

function formatComment(text: string, style: PostProcessorConfig['commentStyle']): string {
  if (style === 'parens') return `(${text})`;
  if (style === 'tpa_dollar') return `$=${text}`;
  return `; ${text}`;
}

function getHeaderVersionParts(version: PostProcessorConfig['tpaHeaderVersion']): {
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

function buildToolReferenceComments(tools: ToolMapping[]): string[] {
  if (!tools.length) return [];
  return [
    '; Tool Table Mapping (ArtCAM -> TPA #201)',
    ...tools.slice(0, 12).map(
      (t) =>
        `; T${t.artcamToolNumber} -> TPA #201=${t.tpaToolNumber} | D=${t.diameter}mm | S=${t.spindleRpm} | F=${t.feedRate}mm/min`
    ),
  ];
}

export function generateArtcamConFile(
  config: PostProcessorConfig,
  tools: ToolMapping[]
): string {
  const dec = config.decimals;
  const fmtDec = `1.${dec}`;
  const fmtN = config.useLineNumbers ? '[N] ' : '';
  const lineEnd = config.lineEnding === 'crlf' ? '\\13\\10' : '\\10';
  const ext = config.fileExtension.replace(/^\./, '').trim() || 'nc';

  const lines: string[] = [];

  lines.push('; ===============================================================');
  lines.push('; Generated for ArtCAM Configurable Post Processor (.con)');
  lines.push(`; Profile: ${config.profileName}`);
  lines.push(
    `; Mode: ${
      config.outputMode === 'tpa_iso'
        ? 'TPA ISO G-Code (Recommended for Converter / ISO Import)'
        : 'TPA Albatros Direct TCN Template (Calibrated to KDT KN-3713 v2.7.15)'
    }`
  );
  lines.push('; Install in: C:\\Program Files\\Autodesk\\ArtCAM <Version>\\postp\\');
  lines.push('; ===============================================================');
  lines.push(...buildToolReferenceComments(tools));
  lines.push('');

  lines.push(`DESCRIPTION = "${config.description}"`);
  lines.push(`FILE_EXTENSION = "${ext}"`);
  lines.push('UNITS = MM');
  lines.push(`END_LINE = "${lineEnd}"`);
  lines.push('');

  if (config.useLineNumbers) {
    lines.push(`FORMAT = [N|@|N|1.0]`);
    lines.push(`LINE_NUM_START = ${config.lineNumberStart}`);
    lines.push(`LINE_NUM_INCREMENT = ${config.lineNumberIncrement}`);
    lines.push('LINE_NUM_MAXIMUM = 999999');
    lines.push('');
  }

  if (config.outputMode === 'tpa_iso') {
    lines.push('; ---- Variable Formats ----');
    lines.push(`FORMAT = [S|@|S|1.0]`);
    lines.push(`FORMAT = [F|#|F|1.0]`);
    lines.push(`FORMAT = [T|@||1.0]`);
    lines.push(`FORMAT = [X|#|X|${fmtDec}]`);
    lines.push(`FORMAT = [Y|#|Y|${fmtDec}]`);
    lines.push(`FORMAT = [Z|#|Z|${fmtDec}]`);
    lines.push(`FORMAT = [XH|@|X|${fmtDec}]`);
    lines.push(`FORMAT = [YH|@|Y|${fmtDec}]`);
    lines.push(`FORMAT = [ZH|@|Z|${fmtDec}]`);

    if (config.arcSupport === 'ij') {
      lines.push(`FORMAT = [I|@|I|${fmtDec}]`);
      lines.push(`FORMAT = [J|@|J|${fmtDec}]`);
    }
    lines.push('');

    lines.push('; ---- Program Start ----');
    lines.push(`START = "${formatComment(config.profileName, config.commentStyle)}"`);
    lines.push(
      `START = "${formatComment(
        config.zOrigin === 'top' ? 'Z-Zero: Top of Material' : 'Z-Zero: Machine Bed / Spoilboard',
        config.commentStyle
      )}"`
    );
    lines.push(`START = "${fmtN}G21"`);
    lines.push(`START = "${fmtN}G90"`);
    lines.push(`START = "${fmtN}G17"`);
    lines.push(`START = "${fmtN}G40 G49 G80"`);
    lines.push(`START = "${fmtN}G0 [ZH]"`);

    if (config.includeToolChange) {
      if (config.toolChangeFormat === 't_m6') {
        lines.push(`START = "${fmtN}T[T] M6"`);
      } else if (config.toolChangeFormat === 'm6_t') {
        lines.push(`START = "${fmtN}M6 T[T]"`);
      } else if (config.toolChangeFormat === 't_only') {
        lines.push(`START = "${fmtN}T[T]"`);
      }
    }

    if (config.includeSpindleCommands) {
      lines.push(`START = "${fmtN}[S] M3"`);
      if (config.spindleWaitSeconds > 0) {
        lines.push(`START = "${fmtN}G4 P${config.spindleWaitSeconds}"`);
      }
    }

    if (config.includeCoolantOrDust && config.dustStartCode.trim()) {
      lines.push(`START = "${fmtN}${config.dustStartCode.trim()}"`);
    }
    lines.push('');

    lines.push('; ---- Rapid Moves ----');
    lines.push(`FIRST_RAPID_RATE_MOVE = "${fmtN}G0 [X] [Y] [Z]"`);
    lines.push(`RAPID_RATE_MOVE = "${fmtN}G0 [X] [Y] [Z]"`);
    lines.push('');

    lines.push('; ---- Feed Moves ----');
    lines.push(`FIRST_FEED_RATE_MOVE = "${fmtN}G1 [X] [Y] [Z] [F]"`);
    lines.push(`FEED_RATE_MOVE = "${fmtN}G1 [X] [Y] [Z]"`);
    lines.push('');

    if (config.arcSupport === 'ij') {
      lines.push('; ---- Circular Arcs (G2/G3 Incremental I,J) ----');
      lines.push('ARC_CENTRE_HEADER_TYPE = "INCREMENTAL"');
      lines.push(`FIRST_CW_ARC_MOVE = "${fmtN}G2 [X] [Y] [I] [J] [F]"`);
      lines.push(`CW_ARC_MOVE = "${fmtN}G2 [X] [Y] [I] [J]"`);
      lines.push(`FIRST_CCW_ARC_MOVE = "${fmtN}G3 [X] [Y] [I] [J] [F]"`);
      lines.push(`CCW_ARC_MOVE = "${fmtN}G3 [X] [Y] [I] [J]"`);
      lines.push('');
    } else {
      lines.push('; ---- Arcs Linearized (Safe Line Segments Only) ----');
      lines.push('; Arc definitions omitted so ArtCAM converts curves to short G1 segments.');
      lines.push('');
    }

    if (config.includeToolChange && config.toolChangeFormat !== 'none') {
      lines.push('; ---- Tool Change Block ----');
      lines.push(`TOOLCHANGE = "${fmtN}G0 [ZH]"`);
      if (config.includeSpindleCommands) {
        lines.push(`TOOLCHANGE = "${fmtN}M5"`);
      }
      if (config.toolChangeFormat === 't_m6') {
        lines.push(`TOOLCHANGE = "${fmtN}T[T] M6"`);
      } else if (config.toolChangeFormat === 'm6_t') {
        lines.push(`TOOLCHANGE = "${fmtN}M6 T[T]"`);
      } else {
        lines.push(`TOOLCHANGE = "${fmtN}T[T]"`);
      }
      if (config.includeSpindleCommands) {
        lines.push(`TOOLCHANGE = "${fmtN}[S] M3"`);
        if (config.spindleWaitSeconds > 0) {
          lines.push(`TOOLCHANGE = "${fmtN}G4 P${config.spindleWaitSeconds}"`);
        }
      }
      lines.push('');
    }

    lines.push('; ---- Program End ----');
    lines.push(`END = "${fmtN}G0 Z${config.safeZ.toFixed(dec)}"`);
    if (config.includeCoolantOrDust && config.dustStopCode.trim()) {
      lines.push(`END = "${fmtN}${config.dustStopCode.trim()}"`);
    }
    if (config.includeSpindleCommands) {
      lines.push(`END = "${fmtN}M5"`);
    }
    lines.push(
      `END = "${fmtN}G0 X${config.homeX.toFixed(dec)} Y${config.homeY.toFixed(
        dec
      )} Z${config.homeZ.toFixed(dec)}"`
    );
    lines.push(`END = "${fmtN}M30"`);
  } else {
    // Calibrated TPA Direct TCN Template
    const { pathVer, tcnVer, isKn3713 } = getHeaderVersionParts(config.tpaHeaderVersion);
    lines.push('; ---- TPA Albatros Direct TCN Variable Formats ----');
    lines.push('; NOTE: Direct ArtCAM .con output uses UTF-8/ANSI by default, whereas');
    lines.push('; KDT KN-3713 TpaCAD 2.7.15 saves files as UTF-16LE BOM (\'code=unicode).');
    lines.push('; Prefer the ISO .nc -> TCN Converter tab for exact UTF-16LE .tcn output.');
    lines.push('');
    lines.push(`FORMAT = [S|@||1.0]`);
    lines.push(`FORMAT = [F|@||1.0]`);
    lines.push(`FORMAT = [T|@||1.0]`);
    lines.push(`FORMAT = [X|@|#1=|${fmtDec}]`);
    lines.push(`FORMAT = [Y|@|#2=|${fmtDec}]`);
    lines.push(`FORMAT = [Z|@|#3=|${fmtDec}]`);
    lines.push(`FORMAT = [XH|@|#1=|${fmtDec}]`);
    lines.push(`FORMAT = [YH|@|#2=|${fmtDec}]`);
    lines.push(`FORMAT = [ZH|@|#3=|${fmtDec}]`);
    lines.push('');

    lines.push('; ---- TPA .tcn Header ----');
    lines.push(`START = "TPA\\\\ALBATROS\\\\EDICAD\\\\${pathVer}"`);
    if (isKn3713) {
      lines.push(`START = "::SIDE=${config.workSide};"`);
      lines.push(
        `START = "::UNm DL=${config.defaultPanelDL} DH=${config.defaultPanelDH} DS=${config.defaultPanelDS}"`
      );
      lines.push(`START = "'tcn version=${tcnVer}"`);
      lines.push(`START = "'code=ansi"`);
      lines.push('START = "EXE{"');
      for (let k = 0; k <= 4; k++) lines.push(`START = "#${k}=0"`);
      lines.push('START = "}EXE"');
      lines.push('START = "OFFS{"');
      for (let k = 0; k <= 7; k++) lines.push(`START = "#${k}=0|0"`);
      lines.push('START = "}OFFS"');
      lines.push('START = "VARV{"');
      for (let k = 0; k <= 7; k++) lines.push(`START = "#${k}=0|0"`);
      lines.push('START = "}VARV"');
      lines.push('START = "VAR{"');
      lines.push('START = "}VAR"');
      lines.push('START = "SPEC{"');
      lines.push('START = "}SPEC"');
      lines.push('START = "INFO{"');
      lines.push('START = "}INFO"');
      lines.push('START = "OPTI{"');
      lines.push('START = ":: OPTTOOL=%;0 OPTX=%;0 OPTY=%;0 OPT7=%;0"');
      lines.push('START = "}OPTI"');
      lines.push('START = "LINK{"');
      lines.push('START = "}LINK"');
      lines.push(`START = "SIDE#${config.workSide}{"`);
      lines.push(`START = "$=Main"`);
    } else {
      lines.push(`START = "$=${config.description}"`);
      lines.push(`START = "w#0 h#0 s#0 tcn version=${tcnVer} \`code=ansi"`);
      lines.push(
        `START = "::DL=${config.defaultPanelDL.toFixed(2)} DH=${config.defaultPanelDH.toFixed(
          2
        )} DS=${config.defaultPanelDS.toFixed(2)}"`
      );
      lines.push(`START = "SIDE#${config.workSide}{"`);
      lines.push(`START = "$=Side ${config.workSide} - ArtCAM Export"`);
    }
    lines.push('');

    const wfPrefix = isKn3713 ? 'WF=1  ' : '';
    const extraKnFlags = isKn3713
      ? ` #52=0 #54=0 #201=[T] #203=${config.defaultCompensationCode} #204=1 #205=${config.defaultWorkTypeCode} #1001=100 #8101=0 #8096=0 #8095=0 #8094=0 #50=0 #37=0 #40=0 #39=0 #46=0 #8135=0 #8136=0 #38=0 #8180=0 #8181=0 #8128=0 #8185=0 #8186=0 #8129=0`
      : ` #201=[T] #203=${config.defaultCompensationCode} #205=${config.defaultWorkTypeCode} #2002=[S] #2005=[F]`;

    lines.push('; ---- First Cut Entry (W#89 Setup Block) ----');
    lines.push(
      `FIRST_FEED_RATE_MOVE = "W#89{ ::WTs ${wfPrefix}#8015=0 [X] [Y] [Z]${extraKnFlags} }W"`
    );
    lines.push('');

    lines.push('; ---- Rapid Positioning (Converted to W#89 Safe Setup) ----');
    lines.push(
      `RAPID_RATE_MOVE = "W#89{ ::WTs ${wfPrefix}#8015=0 [X] [Y] [Z]${extraKnFlags} }W"`
    );
    lines.push('');

    lines.push('; ---- Linear Milling Moves (W#2201) ----');
    lines.push(`FEED_RATE_MOVE = "W#2201{ ::WTl ${wfPrefix}#8015=0 [X] [Y] [Z] }W"`);
    lines.push('');

    lines.push('; ---- End of Side Block(s) ----');
    lines.push('END = "}SIDE"');
    if (isKn3713) {
      for (const [sideNum, sideLabel] of [
        ['1', 'Up'],
        ['3', 'Front'],
        ['4', 'Tail'],
        ['5', 'Back'],
        ['6', 'Head'],
      ]) {
        lines.push(`END = "SIDE#${sideNum}{"`);
        lines.push(`END = "$=${sideLabel}"`);
        lines.push('END = "}SIDE"');
      }
    }
  }

  return lines.join('\r\n');
}

function encodeUtf16LeWithBom(text: string): Uint8Array {
  const bytes = new Uint8Array(2 + text.length * 2);
  // UTF-16LE BOM: 0xFF 0xFE
  bytes[0] = 0xff;
  bytes[1] = 0xfe;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes[2 + i * 2] = code & 0xff;
    bytes[2 + i * 2 + 1] = (code >> 8) & 0xff;
  }
  return bytes;
}

export function downloadTextFile(
  filename: string,
  content: string,
  useCrLf = true,
  encoding: FileEncodingMode = 'utf8'
): void {
  const normalized = useCrLf
    ? content.replace(/\r?\n/g, '\r\n')
    : content.replace(/\r\n/g, '\n');

  let blob: Blob;
  if (encoding === 'utf16le') {
    const bytes = encodeUtf16LeWithBom(normalized);
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    blob = new Blob([buffer], { type: 'application/octet-stream' });
  } else {
    blob = new Blob([normalized], { type: 'text/plain;charset=utf-8' });
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
