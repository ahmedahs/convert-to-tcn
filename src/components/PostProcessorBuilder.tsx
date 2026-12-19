import React from 'react';
import { AlertTriangle, ArrowLeft, Info } from 'lucide-react';
import { MACHINE_PRESETS } from '../data/presets';
import { PostProcessorConfig, ToolMapping } from '../types/cnc';
import { generateArtcamConFile } from '../lib/postProcessor';
import { CodeConsole } from './CodeConsole';

interface PostProcessorBuilderProps {
  config: PostProcessorConfig;
  activePresetId: string;
  tools: ToolMapping[];
  onChangeConfig: (next: PostProcessorConfig) => void;
  onSelectPreset: (presetId: string) => void;
  onOpenConverter: () => void;
}

export const PostProcessorBuilder: React.FC<PostProcessorBuilderProps> = ({
  config,
  activePresetId,
  tools,
  onChangeConfig,
  onSelectPreset,
  onOpenConverter,
}) => {
  const conCode = generateArtcamConFile(config, tools);
  const safeFilename = `${config.profileName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'KDT_TPA'}.con`;

  const update = <K extends keyof PostProcessorConfig>(
    key: K,
    value: PostProcessorConfig[K]
  ) => {
    onChangeConfig({ ...config, [key]: value });
  };

  return (
    <div className="space-y-8">
      {/* Direct answer hero section - concise, factual, immediately actionable */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-3">
          <p className="text-xs font-medium text-[#C84B18]">
            ملفات Post Processor مخصصة لبرنامج ArtCAM · ماكينات KDT بنظام TPA
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight [text-wrap:balance]">
            نعم، يمكنك الربط عبر ملف <span dir="ltr" className="font-mono text-[#C84B18]">.con</span> ومحول <span dir="ltr" className="font-mono">.tcn</span> المدمج
          </h1>
          <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-3xl">
            لا يدعم برنامج ArtCAM الاتصال المباشر عبر الكابل مع نظام TPA Albatros؛ الربط الفعلي يتم بتثبيت ملف تعريف
            (<span dir="ltr" className="font-mono text-slate-800">.con</span>) داخل مجلد <span dir="ltr" className="font-mono text-slate-800">postp</span> في ArtCAM لتصدير مسار نظيف، ثم تحويله فورًا إلى ملف <span dir="ltr" className="font-mono text-slate-800">.tcn</span> جاهز للتشغيل على TpaCAD في ماكينة KDT.
          </p>
        </div>
        <div className="lg:col-span-4 rounded-lg border border-[#DCE2E8] bg-white p-4 space-y-3">
          <div className="text-xs font-semibold text-slate-900">مسار العمل الموصى به في المصنع</div>
          <ol className="text-xs text-slate-600 space-y-2 leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="font-mono font-semibold text-[#C84B18] tabular-nums shrink-0">01</span>
              <span>نزّل ملف <span dir="ltr" className="font-mono">.con</span> وضعه داخل مجلد <span dir="ltr" className="font-mono">ArtCAM/postp/</span>.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono font-semibold text-[#C84B18] tabular-nums shrink-0">02</span>
              <span>احفظ مسار القطع من ArtCAM بامتداد <span dir="ltr" className="font-mono">.nc</span> باستخدام البوست الجديد.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono font-semibold text-[#C84B18] tabular-nums shrink-0">03</span>
              <span>افتح تبويب <strong>محول G-Code إلى TCN</strong> لتوليد <span dir="ltr" className="font-mono">.tcn</span> مطابق لأبعاد اللوح.</span>
            </li>
          </ol>
          <button
            type="button"
            onClick={onOpenConverter}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-900 bg-[#EEF1F4] hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
          >
            الانتقال إلى محول G-Code إلى TCN
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Preset selector bar */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-slate-900">01. اختر نموذج ماكينة KDT</h2>
          <span className="text-xs text-slate-500">تتغير الإعدادات والملف تلقائيًا</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {MACHINE_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className={`text-right rounded-lg border p-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C84B18] ${
                  active
                    ? 'border-[#C84B18] bg-[#FDF2ED]'
                    : 'border-[#DCE2E8] bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <span className="text-sm font-semibold text-slate-900 truncate">{preset.name}</span>
                  <span className="text-[11px] font-mono text-slate-500 shrink-0" dir="ltr">
                    .{preset.configPatch.fileExtension}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{preset.controllerNote}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main split workspace: Configuration controls + Live .con output */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Settings Form */}
        <div className="xl:col-span-5 rounded-lg border border-[#DCE2E8] bg-white divide-y divide-[#EEF1F4]">
          {/* Output mode */}
          <div className="p-5 space-y-3">
            <div className="text-sm font-semibold text-slate-900">02. وضع التصدير في ملف .con</div>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#EEF1F4] rounded-md">
              <button
                type="button"
                onClick={() => {
                  onChangeConfig({
                    ...config,
                    outputMode: 'tpa_iso',
                    fileExtension: config.fileExtension === 'tcn' ? 'nc' : config.fileExtension,
                    commentStyle: config.commentStyle === 'tpa_dollar' ? 'semicolon' : config.commentStyle,
                  });
                }}
                className={`px-3 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  config.outputMode === 'tpa_iso'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ISO G-Code (.nc) الموصى به
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeConfig({
                    ...config,
                    outputMode: 'tpa_tcn_direct',
                    fileExtension: 'tcn',
                    commentStyle: 'tpa_dollar',
                  });
                }}
                className={`px-3 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  config.outputMode === 'tpa_tcn_direct'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                TPA TCN مباشر (تجريبي)
              </button>
            </div>

            {config.outputMode === 'tpa_tcn_direct' ? (
              <div className="flex items-start gap-2.5 p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  تنبيه هندسي: لغة ArtCAM الداخلية (<span dir="ltr" className="font-mono">.con</span>) لا تحسب أبعاد اللوح <span dir="ltr" className="font-mono">DL/DH/DS</span> تلقائيًا ولا تغلق كتل الأقواس المعقدة. للقطع الإنتاجي استخدم وضع <strong>ISO (.nc)</strong> ثم مرّر الملف على تبويب <strong>محول TCN</strong>.
                </span>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 p-3 rounded-md bg-[#F8FAFC] border border-[#DCE2E8] text-xs text-slate-600 leading-relaxed">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-slate-500" />
                <span>
                  يُنتج هذا البوست ملف <span dir="ltr" className="font-mono">.{config.fileExtension}</span> متوافقًا مع استيراد ISO في بعض إصدارات TPA، وجاهزًا للتحويل الدقيق إلى <span dir="ltr" className="font-mono">.tcn</span> داخل التطبيق.
                </span>
              </div>
            )}
          </div>

          {/* Identity & Formatting */}
          <div className="p-5 space-y-4">
            <div className="text-sm font-semibold text-slate-900">الهوية وتنسيق الإحداثيات</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs text-slate-600">اسم ملف البوست</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.profileName}
                  onChange={(e) => update('profileName', e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-[#DCE2E8] rounded-md bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-slate-600">امتداد الملف الناتج</span>
                <input
                  type="text"
                  dir="ltr"
                  value={config.fileExtension}
                  onChange={(e) => update('fileExtension', e.target.value)}
                  placeholder="nc"
                  className="w-full px-3 py-2 text-xs font-mono border border-[#DCE2E8] rounded-md bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs text-slate-600">الوصف الظاهر داخل قائمة ArtCAM</span>
              <input
                type="text"
                dir="ltr"
                value={config.description}
                onChange={(e) => update('description', e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-[#DCE2E8] rounded-md bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
              />
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-xs text-slate-600">مرجع Z</span>
                <select
                  value={config.zOrigin}
                  onChange={(e) => update('zOrigin', e.target.value as PostProcessorConfig['zOrigin'])}
                  className="w-full px-2.5 py-2 text-xs border border-[#DCE2E8] rounded-md bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                >
                  <option value="top">أعلى اللوح (موصى به)</option>
                  <option value="bottom">قاعدة اللوح / السبوّرد</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-slate-600">الخانات العشرية</span>
                <select
                  value={config.decimals}
                  onChange={(e) => update('decimals', Number(e.target.value) as 2 | 3 | 4)}
                  className="w-full px-2.5 py-2 text-xs font-mono border border-[#DCE2E8] rounded-md bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                >
                  <option value={2}>0.00</option>
                  <option value={3}>0.000</option>
                  <option value={4}>0.0000 (KN-3713)</option>
                </select>
              </label>
              <label className="block space-y-1 col-span-2 sm:col-span-1">
                <span className="text-xs text-slate-600">نهاية السطر</span>
                <select
                  value={config.lineEnding}
                  onChange={(e) => update('lineEnding', e.target.value as PostProcessorConfig['lineEnding'])}
                  className="w-full px-2.5 py-2 text-xs font-mono border border-[#DCE2E8] rounded-md bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                >
                  <option value="crlf">Windows (CRLF)</option>
                  <option value="lf">Unix (LF)</option>
                </select>
              </label>
            </div>
          </div>

          {/* Mode-specific controls */}
          {config.outputMode === 'tpa_iso' ? (
            <div className="p-5 space-y-4">
              <div className="text-sm font-semibold text-slate-900">الحركة والأمان والأداة</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">Safe Z (مم)</span>
                  <input
                    type="number"
                    dir="ltr"
                    value={config.safeZ}
                    onChange={(e) => update('safeZ', Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">Home X</span>
                  <input
                    type="number"
                    dir="ltr"
                    value={config.homeX}
                    onChange={(e) => update('homeX', Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">Home Y</span>
                  <input
                    type="number"
                    dir="ltr"
                    value={config.homeY}
                    onChange={(e) => update('homeY', Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">Home Z</span>
                  <input
                    type="number"
                    dir="ltr"
                    value={config.homeZ}
                    onChange={(e) => update('homeZ', Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">معالجة الأقواس</span>
                  <select
                    value={config.arcSupport}
                    onChange={(e) => update('arcSupport', e.target.value as PostProcessorConfig['arcSupport'])}
                    className="w-full px-2.5 py-2 text-xs border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  >
                    <option value="ij">أقواس حقيقية (G2/G3 I,J)</option>
                    <option value="linear">تقسيم خطي G1 (الأكثر أمانًا)</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">صيغة تبديل الأداة</span>
                  <select
                    value={config.toolChangeFormat}
                    onChange={(e) => {
                      const val = e.target.value as PostProcessorConfig['toolChangeFormat'];
                      onChangeConfig({
                        ...config,
                        toolChangeFormat: val,
                        includeToolChange: val !== 'none',
                      });
                    }}
                    className="w-full px-2.5 py-2 text-xs border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  >
                    <option value="t_m6">T[T] M6 (قياسي KDT)</option>
                    <option value="m6_t">M6 T[T]</option>
                    <option value="t_only">T[T] فقط</option>
                    <option value="none">بدون تبديل أداة</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2.5 pt-1 text-xs text-slate-700">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.useLineNumbers}
                    onChange={(e) => update('useLineNumbers', e.target.checked)}
                    className="accent-[#C84B18]"
                  />
                  ترقيم الأسطر (N10, N20)
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.includeSpindleCommands}
                    onChange={(e) => update('includeSpindleCommands', e.target.checked)}
                    className="accent-[#C84B18]"
                  />
                  تشغيل/إيقاف المغزل (M3/M5)
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.includeCoolantOrDust}
                    onChange={(e) => update('includeCoolantOrDust', e.target.checked)}
                    className="accent-[#C84B18]"
                  />
                  أمر شفط الغبار ({config.dustStartCode}/{config.dustStopCode})
                </label>
              </div>

              {config.includeSpindleCommands && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-600">زمن تسارع المغزل G4 (ثانية)</span>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      dir="ltr"
                      value={config.spindleWaitSeconds}
                      onChange={(e) => update('spindleWaitSeconds', Number(e.target.value) || 0)}
                      className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-600">صيغة التعليقات</span>
                    <select
                      value={config.commentStyle}
                      onChange={(e) => update('commentStyle', e.target.value as PostProcessorConfig['commentStyle'])}
                      className="w-full px-2.5 py-2 text-xs border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                    >
                      <option value="semicolon">فاصلة منقوطة (;)</option>
                      <option value="parens">أقواس (...)</option>
                      <option value="tpa_dollar">TPA ($=)</option>
                    </select>
                  </label>
                </div>
              )}
            </div>
          ) : (
            <div className="p-5 space-y-4">
              <div className="text-sm font-semibold text-slate-900">إعدادات قالب TPA .tcn</div>
              <div className="grid grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">الطول DL (مم)</span>
                  <input
                    type="number"
                    dir="ltr"
                    value={config.defaultPanelDL}
                    onChange={(e) => update('defaultPanelDL', Number(e.target.value) || 100)}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">العرض DH (مم)</span>
                  <input
                    type="number"
                    dir="ltr"
                    value={config.defaultPanelDH}
                    onChange={(e) => update('defaultPanelDH', Number(e.target.value) || 100)}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">السُمك DS (مم)</span>
                  <input
                    type="number"
                    dir="ltr"
                    value={config.defaultPanelDS}
                    onChange={(e) => update('defaultPanelDS', Number(e.target.value) || 1)}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">إصدار ترويسة TCN</span>
                  <select
                    value={config.tpaHeaderVersion}
                    onChange={(e) =>
                      update('tpaHeaderVersion', e.target.value as PostProcessorConfig['tpaHeaderVersion'])
                    }
                    className="w-full px-2.5 py-2 text-xs font-mono border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  >
                    <option value="kn3713_2.7.15">02.00 / v2.7.15 (KN-3713)</option>
                    <option value="01.00_2.4.0">01.00 / v2.4.0</option>
                    <option value="01.00_2.0.0">01.00 / v2.0.0</option>
                    <option value="02.00_3.0.0">02.00 / v3.0.0</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">وجه العمل</span>
                  <select
                    value={config.workSide}
                    onChange={(e) => update('workSide', e.target.value as PostProcessorConfig['workSide'])}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  >
                    <option value="0">SIDE#0 (Main · KN-3713)</option>
                    <option value="1">SIDE#1 (Up)</option>
                    <option value="2">SIDE#2</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">تعويض الأداة #203</span>
                  <select
                    value={config.defaultCompensationCode}
                    onChange={(e) => update('defaultCompensationCode', Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  >
                    <option value={0}>0 · منتصف المسار</option>
                    <option value={1}>1 · يمين المسار</option>
                    <option value={2}>2 · يسار المسار</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-600">رمز التقنية #205</span>
                  <input
                    type="number"
                    dir="ltr"
                    value={config.defaultWorkTypeCode}
                    onChange={(e) => update('defaultWorkTypeCode', Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Live generated .con preview */}
        <div className="xl:col-span-7 space-y-3">
          <CodeConsole
            title="معاينة ملف Post Processor الجاهز لبرنامج ArtCAM"
            filename={safeFilename}
            code={conCode}
            language="con"
            crlf={config.lineEnding === 'crlf'}
            maxHeightClass="max-h-[600px]"
          />
          <p className="text-xs text-slate-500 leading-relaxed">
            مسار التثبيت في جهاز التصميم:{' '}
            <span dir="ltr" className="font-mono text-slate-700">
              C:\Program Files\Autodesk\ArtCAM [الإصدار]\postp\{safeFilename}
            </span>{' '}
            — بعد النسخ، أعد تشغيل ArtCAM وستجد البوست الجديد داخل قائمة Save Toolpaths.
          </p>
        </div>
      </section>
    </div>
  );
};
