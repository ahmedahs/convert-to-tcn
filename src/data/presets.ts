import {
  MachinePreset,
  PostProcessorConfig,
  SampleGcode,
  TcnConversionSettings,
  ToolMapping,
} from '../types/cnc';

export const DEFAULT_POST_CONFIG: PostProcessorConfig = {
  profileName: 'KDT_KN3713_TPA_ISO_mm',
  description: 'KDT KN-3713 (TPA/TpaCAD) - Ready ISO (mm)',
  outputMode: 'tpa_iso',
  fileExtension: 'nc',
  decimals: 3,
  useLineNumbers: true,
  lineNumberStart: 10,
  lineNumberIncrement: 10,
  zOrigin: 'top',
  arcSupport: 'ij',
  safeZ: 30,
  homeX: 0,
  homeY: 0,
  homeZ: 60,
  includeToolChange: true,
  toolChangeFormat: 't_m6',
  includeSpindleCommands: true,
  spindleWaitSeconds: 2,
  includeCoolantOrDust: false,
  dustStartCode: 'M8',
  dustStopCode: 'M9',
  commentStyle: 'semicolon',
  lineEnding: 'crlf',
  defaultPanelDL: 2000,
  defaultPanelDH: 2000,
  defaultPanelDS: 18,
  tpaHeaderVersion: 'kn3713_2.7.15',
  workSide: '0',
  defaultCompensationCode: 1,
  defaultWorkTypeCode: 1002,
};

export const MACHINE_PRESETS: MachinePreset[] = [
  {
    id: 'kdt_kn3713_tpa',
    name: 'KDT KN-3713 (TPA)',
    model: 'KN-3713DP / KN-3713DPC',
    controllerNote: 'معاير على ملفك الحقيقي · v2.7.15 · UTF-16LE · SIDE#0',
    description:
      'مضبوط بدقة حسب ملف TpaCAD المرسل من ماكينتك KN-3713 (EDICAD\\02.00:967، #205=1002، #201=1).',
    configPatch: {
      profileName: 'KDT_KN3713_TPA_ISO_mm',
      description: 'KDT KN-3713 (TPA/TpaCAD 2.7.15) - ISO (mm)',
      outputMode: 'tpa_iso',
      fileExtension: 'nc',
      decimals: 3,
      useLineNumbers: true,
      lineNumberStart: 10,
      lineNumberIncrement: 10,
      arcSupport: 'ij',
      zOrigin: 'top',
      safeZ: 30,
      homeZ: 60,
      includeToolChange: true,
      toolChangeFormat: 't_m6',
      includeSpindleCommands: true,
      spindleWaitSeconds: 2,
      commentStyle: 'semicolon',
      defaultPanelDL: 2000,
      defaultPanelDH: 2000,
      defaultPanelDS: 18,
      tpaHeaderVersion: 'kn3713_2.7.15',
      workSide: '0',
      defaultCompensationCode: 1,
      defaultWorkTypeCode: 1002,
    },
  },
  {
    id: 'kdt_kn3710_iso',
    name: 'KDT KN-3710D (ATC)',
    model: 'KN-3710D / KN-3710DE',
    controllerNote: 'تبديل أدوات أوتوماتيكي · مسارات آمنة للتحويل إلى TCN',
    description:
      'الإعداد الموصى به لإخراج ملفات .nc نظيفة من ArtCAM ثم تحويلها إلى .tcn أو استيرادها كملف ISO في نظام TPA.',
    configPatch: {
      profileName: 'KDT_KN3710D_TPA_ISO_mm',
      description: 'KDT KN-3710D ATC - TPA Ready ISO (mm)',
      outputMode: 'tpa_iso',
      fileExtension: 'nc',
      decimals: 3,
      useLineNumbers: true,
      lineNumberStart: 10,
      lineNumberIncrement: 10,
      arcSupport: 'ij',
      zOrigin: 'top',
      safeZ: 25,
      homeZ: 60,
      includeToolChange: true,
      toolChangeFormat: 't_m6',
      includeSpindleCommands: true,
      spindleWaitSeconds: 2,
      commentStyle: 'semicolon',
    },
  },
  {
    id: 'kdt_kn2709_nesting',
    name: 'KDT KN-2709 (Nesting)',
    model: 'KN-2709 / KN-2712',
    controllerNote: 'تقطيع الألواح الكبيرة 1220×2440 مم · مرجع Z أعلى اللوح',
    description:
      'مضبوط لتقطيع ألواح MDF والميلامين بأبعاد قياسية مع دعم الأقواس الخطية الآمنة لتفادي أخطاء I/J في بعض إصدارات TPA.',
    configPatch: {
      profileName: 'KDT_KN2709_Nesting_mm',
      description: 'KDT KN-2709 Nesting - Safe Linear ISO (mm)',
      outputMode: 'tpa_iso',
      fileExtension: 'nc',
      decimals: 2,
      useLineNumbers: false,
      arcSupport: 'linear',
      zOrigin: 'top',
      safeZ: 20,
      homeZ: 50,
      includeToolChange: true,
      toolChangeFormat: 't_m6',
      includeSpindleCommands: true,
      spindleWaitSeconds: 2,
      defaultPanelDL: 2440,
      defaultPanelDH: 1220,
      defaultPanelDS: 18,
    },
  },
  {
    id: 'kdt_tpa_direct_tcn',
    name: 'TPA Albatros مباشر (.tcn)',
    model: 'TpaCAD / EDICAD',
    controllerNote: 'قالب تجريبي مباشر بصيغة v2.7.15 و W#89 و W#2201',
    description:
      'يولّد ملف .con يُخرج ترويسة KN-3713 وكتل W#89 / W#2201 مباشرة. يُنصح باستخدام تبويب محول TCN للحصول على ترميز UTF-16LE الكامل.',
    configPatch: {
      profileName: 'KDT_KN3713_Direct_TCN',
      description: 'KDT KN-3713 TPA v2.7.15 Direct TCN (mm)',
      outputMode: 'tpa_tcn_direct',
      fileExtension: 'tcn',
      decimals: 4,
      useLineNumbers: false,
      arcSupport: 'linear',
      zOrigin: 'top',
      includeToolChange: false,
      includeSpindleCommands: false,
      commentStyle: 'tpa_dollar',
      tpaHeaderVersion: 'kn3713_2.7.15',
      workSide: '0',
      defaultPanelDL: 2000,
      defaultPanelDH: 2000,
      defaultPanelDS: 18,
      defaultCompensationCode: 1,
      defaultWorkTypeCode: 1002,
    },
  },
  {
    id: 'kdt_kd612_drilling',
    name: 'KDT KD-612 (تثقيب وتفريز)',
    model: 'KD-612KH / KD-612M',
    controllerNote: 'أعمال الأبواب والألواح الدقيقة · خطوات Z أمان أعلى',
    description:
      'مخصص لماكينات الكبس والتثقيب الجانبي التي تحتاج خلوص Z مرتفع وأوامر نظيفة قابلة للتحويل السريع إلى TpaCAD.',
    configPatch: {
      profileName: 'KDT_KD612_TPA_ISO_mm',
      description: 'KDT KD-612 Drilling & Routing ISO (mm)',
      outputMode: 'tpa_iso',
      fileExtension: 'iso',
      decimals: 3,
      useLineNumbers: true,
      lineNumberStart: 10,
      lineNumberIncrement: 5,
      arcSupport: 'ij',
      zOrigin: 'top',
      safeZ: 30,
      homeZ: 65,
      includeToolChange: true,
      toolChangeFormat: 't_only',
      includeSpindleCommands: true,
      spindleWaitSeconds: 3,
      defaultPanelDL: 800,
      defaultPanelDH: 450,
      defaultPanelDS: 18,
    },
  },
];

export const DEFAULT_TOOL_TABLE: ToolMapping[] = [
  {
    id: 'tool-1',
    artcamToolNumber: 1,
    tpaToolNumber: 1,
    name: 'ريشة قص مستقيم 6 مم (End Mill)',
    category: 'endmill',
    diameter: 6,
    spindleRpm: 18000,
    feedRate: 6000,
    plungeRate: 2000,
    compensationCode: 1,
    notes: 'مطابق للأداة #201=1 في ملف KN-3713 المرسل',
  },
  {
    id: 'tool-2',
    artcamToolNumber: 2,
    tpaToolNumber: 2,
    name: 'ريشة حفر مسطح 8 مم (Roughing)',
    category: 'endmill',
    diameter: 8,
    spindleRpm: 16000,
    feedRate: 7500,
    plungeRate: 2200,
    compensationCode: 1,
    notes: 'لتفريغ الحشوات والجيوب الكبيرة',
  },
  {
    id: 'tool-3',
    artcamToolNumber: 3,
    tpaToolNumber: 3,
    name: 'ريشة حرف V بزاوية 90°',
    category: 'vbit',
    diameter: 22,
    spindleRpm: 18000,
    feedRate: 4000,
    plungeRate: 1500,
    compensationCode: 0,
    notes: 'للزخارف والكتابة والخطوط المائلة',
  },
  {
    id: 'tool-4',
    artcamToolNumber: 4,
    tpaToolNumber: 4,
    name: 'ريشة حفر دائرية 5 مم (Drill)',
    category: 'drill',
    diameter: 5,
    spindleRpm: 6000,
    feedRate: 1500,
    plungeRate: 1500,
    compensationCode: 0,
    notes: 'لثقوب الرفوف والتجميع العمودي',
  },
  {
    id: 'tool-5',
    artcamToolNumber: 5,
    tpaToolNumber: 5,
    name: 'بنطة مفصلات 35 مم (Hinge Cup)',
    category: 'drill',
    diameter: 35,
    spindleRpm: 4500,
    feedRate: 1200,
    plungeRate: 1200,
    compensationCode: 0,
    notes: 'لثقوب مفصلات المطابخ بعمق 12.5 مم',
  },
];

export const DEFAULT_TCN_SETTINGS: TcnConversionSettings = {
  programComment: 'KDT KN-3713 ArtCAM Job',
  panelDL: 2000,
  panelDH: 2000,
  panelDS: 18,
  workSide: '0',
  headerVersion: 'kn3713_2.7.15',
  encoding: 'utf16le',
  zOrigin: 'top',
  mirrorY: false,
  offsetX: 0,
  offsetY: 0,
  arcHandling: 'w2146_3pt',
  chordToleranceMm: 0.5,
  detectDrills: true,
  drillDiameterTolerance: 0.05,
  defaultToolNumber: 1,
  defaultSpindleRpm: 18000,
  defaultFeedRate: 5000,
  feedInMetersPerMin: true,
  includeSpeedOverrides: false,
  decimals: 4,
  compensationCode: 1,
  technologyCode: 1002,
  operationIndex: 100,
  includeEntryW89: true,
  includeSafeHeaderVars: false,
};

export const SAMPLE_GCODES: SampleGcode[] = [
  {
    id: 'cabinet_door',
    title: 'باب خزانة MDF + ثقوب مفصلات',
    summary: 'تفريز إطار داخلي بأداة T1 وحفر ثقبَي مفصلة بأداة T5',
    suggestedDL: 720,
    suggestedDH: 450,
    suggestedDS: 18,
    code: `; ArtCAM Sample - KDT Cabinet Door Panel
G21
G90
G17
G0 Z25.000
T1 M6
S18000 M3
G0 X60.000 Y60.000 Z25.000
G1 Z-4.500 F1800
G1 X660.000 Y60.000 F5500
G1 X660.000 Y390.000
G1 X60.000 Y390.000
G1 X60.000 Y60.000
G0 Z25.000
G0 X90.000 Y90.000
G1 Z-6.000 F1800
G1 X630.000 Y90.000 F5000
G1 X630.000 Y360.000
G1 X90.000 Y360.000
G1 X90.000 Y90.000
G0 Z25.000
T5 M6
S4500 M3
G0 X120.000 Y22.500 Z25.000
G1 Z-12.500 F1200
G0 Z25.000
G0 X600.000 Y22.500 Z25.000
G1 Z-12.500 F1200
G0 Z25.000
M5
G0 X0.000 Y0.000 Z50.000
M30`,
  },
  {
    id: 'arch_arcs',
    title: 'إطار قوس زخرفي (G2 / G3)',
    summary: 'مسار بأقواس دائرية حقيقية لاختبار تحويل W#2101',
    suggestedDL: 600,
    suggestedDH: 400,
    suggestedDS: 18,
    code: `; ArtCAM Sample - Decorative Arch with Arcs
G21
G90
T1 M6
S18000 M3
G0 Z20.000
G0 X80.000 Y50.000
G1 Z-5.000 F1500
G1 X80.000 Y230.000 F4500
G2 X200.000 Y350.000 I120.000 J0.000
G1 X400.000 Y350.000
G2 X520.000 Y230.000 I0.000 J-120.000
G1 X520.000 Y50.000
G1 X80.000 Y50.000
G0 Z20.000
G0 X300.000 Y140.000
G1 Z-3.500 F1500
G3 X300.000 Y260.000 I0.000 J60.000 F4000
G3 X300.000 Y140.000 I0.000 J-60.000
G0 Z20.000
M5
G0 X0.000 Y0.000 Z45.000
M30`,
  },
  {
    id: 'multi_tool_panel',
    title: 'لوح متعدد الأدوات (قص + نقش)',
    summary: 'دمج T2 للتفريغ مع T3 للخطوط الزخرفية و T4 للتثقيب',
    suggestedDL: 900,
    suggestedDH: 600,
    suggestedDS: 18,
    code: `; ArtCAM Sample - Multi Tool Nested Panel
G21
G90
T2 M6
S16000 M3
G0 Z25.000
G0 X40.000 Y40.000
G1 Z-18.000 F2000
G1 X860.000 Y40.000 F6500
G1 X860.000 Y560.000
G1 X40.000 Y560.000
G1 X40.000 Y40.000
G0 Z25.000
T3 M6
S18000 M3
G0 X150.000 Y300.000
G1 Z-2.500 F1500
G1 X450.000 Y480.000 F4000
G1 X750.000 Y300.000
G1 X450.000 Y120.000
G1 X150.000 Y300.000
G0 Z25.000
T4 M6
S6000 M3
G0 X100.000 Y100.000
G1 Z-10.000 F1500
G0 Z25.000
G0 X800.000 Y100.000
G1 Z-10.000 F1500
G0 Z25.000
G0 X800.000 Y500.000
G1 Z-10.000 F1500
G0 Z25.000
G0 X100.000 Y500.000
G1 Z-10.000 F1500
G0 Z25.000
M5
G0 X0.000 Y0.000 Z50.000
M30`,
  },
];
