export type OutputMode = 'tpa_iso' | 'tpa_tcn_direct';
export type ZOriginMode = 'top' | 'bottom';
export type ArcSupportMode = 'ij' | 'linear';
export type LineEndingMode = 'crlf' | 'lf';
export type ToolChangeFormat = 't_m6' | 'm6_t' | 't_only' | 'none';
export type CommentStyle = 'semicolon' | 'parens' | 'tpa_dollar';
export type WorkSide = '0' | '1' | '2' | '3' | '4' | '5' | '6';
export type TcnHeaderVersion = 'kn3713_2.7.15' | '01.00_2.4.0' | '01.00_2.0.0' | '02.00_3.0.0';
export type FileEncodingMode = 'utf16le' | 'utf8';
export type TcnArcHandling = 'w2146_3pt' | 'native_w2101' | 'linearize';
export type DecimalPlaces = 2 | 3 | 4;

export interface PostProcessorConfig {
  profileName: string;
  description: string;
  outputMode: OutputMode;
  fileExtension: string;
  decimals: DecimalPlaces;
  useLineNumbers: boolean;
  lineNumberStart: number;
  lineNumberIncrement: number;
  zOrigin: ZOriginMode;
  arcSupport: ArcSupportMode;
  safeZ: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  includeToolChange: boolean;
  toolChangeFormat: ToolChangeFormat;
  includeSpindleCommands: boolean;
  spindleWaitSeconds: number;
  includeCoolantOrDust: boolean;
  dustStartCode: string;
  dustStopCode: string;
  commentStyle: CommentStyle;
  lineEnding: LineEndingMode;
  // TPA TCN Direct template options
  defaultPanelDL: number;
  defaultPanelDH: number;
  defaultPanelDS: number;
  tpaHeaderVersion: TcnHeaderVersion;
  workSide: WorkSide;
  defaultCompensationCode: number; // #203
  defaultWorkTypeCode: number; // #205
}

export type ToolCategory = 'endmill' | 'vbit' | 'drill' | 'ballnose' | 'surfacing';

export interface ToolMapping {
  id: string;
  artcamToolNumber: number;
  tpaToolNumber: number;
  name: string;
  category: ToolCategory;
  diameter: number;
  spindleRpm: number;
  feedRate: number; // mm/min
  plungeRate: number; // mm/min
  compensationCode: number; // TPA #203 (0=center, 1=right/left per TpaCAD)
  notes: string;
}

export interface MachinePreset {
  id: string;
  name: string;
  model: string;
  controllerNote: string;
  description: string;
  configPatch: Partial<PostProcessorConfig>;
}

export type SegmentType = 'rapid' | 'line' | 'arc_cw' | 'arc_ccw' | 'drill';

export interface ToolpathSegment {
  index: number;
  type: SegmentType;
  toolNumber: number;
  tpaToolNumber: number;
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  // For arcs (in world G-code coords)
  centerX?: number;
  centerY?: number;
  radius?: number;
  // Transformed TPA coordinates
  tpaStartX: number;
  tpaStartY: number;
  tpaStartZ: number;
  tpaEndX: number;
  tpaEndY: number;
  tpaEndZ: number;
  tpaCenterX?: number;
  tpaCenterY?: number;
  feedRate: number;
  spindleRpm: number;
  sourceLine: number;
  rawCommand: string;
}

export interface ConversionDiagnostic {
  level: 'error' | 'warning' | 'info';
  line?: number;
  message: string;
}

export interface TcnConversionSettings {
  programComment: string;
  panelDL: number; // Length X (mm)
  panelDH: number; // Width/Height Y (mm)
  panelDS: number; // Thickness Z (mm)
  workSide: WorkSide;
  headerVersion: TcnHeaderVersion;
  encoding: FileEncodingMode;
  zOrigin: ZOriginMode;
  mirrorY: boolean;
  offsetX: number;
  offsetY: number;
  arcHandling: TcnArcHandling;
  chordToleranceMm: number;
  detectDrills: boolean;
  drillDiameterTolerance: number;
  defaultToolNumber: number;
  defaultSpindleRpm: number;
  defaultFeedRate: number; // mm/min
  feedInMetersPerMin: boolean;
  includeSpeedOverrides: boolean; // emit #2002/#2005 inside W#89
  decimals: DecimalPlaces;
  compensationCode: number; // #203
  technologyCode: number; // #205
  operationIndex: number; // #1001
  includeEntryW89: boolean;
  includeSafeHeaderVars: boolean;
}

export interface ConversionStats {
  totalSegments: number;
  rapidCount: number;
  lineCount: number;
  arcCount: number;
  drillCount: number;
  toolsUsed: number[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  totalCutDistanceMm: number;
  totalRapidDistanceMm: number;
  detectedUnit: 'mm' | 'inch';
  isEmpty: boolean;
}

export interface ConversionResult {
  tcnCode: string;
  segments: ToolpathSegment[];
  diagnostics: ConversionDiagnostic[];
  stats: ConversionStats;
}

export interface SampleGcode {
  id: string;
  title: string;
  summary: string;
  suggestedDL: number;
  suggestedDH: number;
  suggestedDS: number;
  code: string;
}
