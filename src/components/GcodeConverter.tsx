import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, Info, Maximize2, Upload } from 'lucide-react';
import { SAMPLE_GCODES } from '../data/presets';
import { convertGcodeToTcn, parseGcodeBoundingBox } from '../lib/gcodeToTcn';
import { TcnConversionSettings, ToolMapping } from '../types/cnc';
import { CodeConsole } from './CodeConsole';
import { ToolpathCanvas } from './ToolpathCanvas';

interface GcodeConverterProps {
  gcodeInput: string;
  settings: TcnConversionSettings;
  tools: ToolMapping[];
  onChangeGcode: (val: string) => void;
  onChangeSettings: (next: TcnConversionSettings) => void;
}

export const GcodeConverter: React.FC<GcodeConverterProps> = ({
  gcodeInput,
  settings,
  tools,
  onChangeGcode,
  onChangeSettings,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [loadedFileName, setLoadedFileName] = useState('artcam_kdt_job');
  const [viewMode, setViewMode] = useState<'tcn' | 'compare'>('tcn');
  const [isDragging, setIsDragging] = useState(false);

  const result = useMemo(
    () => convertGcodeToTcn(gcodeInput, settings, tools),
    [gcodeInput, settings, tools]
  );

  const update = <K extends keyof TcnConversionSettings>(
    key: K,
    value: TcnConversionSettings[K]
  ) => {
    onChangeSettings({ ...settings, [key]: value });
  };

  const handleFileLoad = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      onChangeGcode(text);
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'converted_job';
      setLoadedFileName(baseName);
      update('programComment', `Converted from ${file.name}`);

      // Auto-suggest panel size if bounds exceed current panel
      const box = parseGcodeBoundingBox(text);
      if (box) {
        const margin = 20;
        const neededDL = Math.max(200, Math.ceil((box.maxX + margin) / 10) * 10);
        const neededDH = Math.max(200, Math.ceil((box.maxY + margin) / 10) * 10);
        onChangeSettings({
          ...settings,
          programComment: `Converted from ${file.name}`,
          panelDL: box.maxX > settings.panelDL ? neededDL : settings.panelDL,
          panelDH: box.maxY > settings.panelDH ? neededDH : settings.panelDH,
        });
      }
    };
    reader.readAsText(file);
  };

  const handleAutoFitPanel = () => {
    const box = parseGcodeBoundingBox(gcodeInput);
    if (!box) return;
    const shiftX = box.minX < 0 ? Math.abs(box.minX) + 10 : 0;
    const shiftY = box.minY < 0 ? Math.abs(box.minY) + 10 : 0;
    const newDL = Math.max(100, Math.ceil((box.maxX + shiftX + 20) / 10) * 10);
    const newDH = Math.max(100, Math.ceil((box.maxY + shiftY + 20) / 10) * 10);
    onChangeSettings({
      ...settings,
      offsetX: Number(shiftX.toFixed(1)),
      offsetY: Number(shiftY.toFixed(1)),
      panelDL: newDL,
      panelDH: newDH,
    });
  };

  const loadSample = (sampleId: string) => {
    const sample = SAMPLE_GCODES.find((s) => s.id === sampleId);
    if (!sample) return;
    onChangeGcode(sample.code);
    setLoadedFileName(sample.id);
    onChangeSettings({
      ...settings,
      programComment: sample.title,
      panelDL: sample.suggestedDL,
      panelDH: sample.suggestedDH,
      panelDS: sample.suggestedDS,
      offsetX: 0,
      offsetY: 0,
    });
  };

  const outputFilename = `${loadedFileName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'kdt_job'}.tcn`;

  return (
    <div className="space-y-6">
      {/* Header row + sample buttons */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            محول ArtCAM G-Code إلى TPA Albatros (<span dir="ltr" className="font-mono text-[#C84B18]">.tcn</span>)
          </h1>
          <p className="text-sm text-slate-600">
            ارفع ملف <span dir="ltr" className="font-mono">.nc</span> أو <span dir="ltr" className="font-mono">.tap</span> أو الصق الكود لتحويله إلى كتل <span dir="ltr" className="font-mono">W#89 / W#2201 / W#2101 / W#81</span> مع معاينة فورية للمسار.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 ml-1">أمثلة جاهزة:</span>
          {SAMPLE_GCODES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => loadSample(s.id)}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCE2E8] bg-white text-slate-700 hover:border-[#C84B18] hover:text-[#C84B18] transition-colors whitespace-nowrap cursor-pointer"
            >
              {s.title}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Input & Settings (right in RTL) + Preview & Output (left in RTL) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Right Column: File Upload / Input + Panel & Conversion Parameters */}
        <div className="xl:col-span-4 space-y-4">
          {/* Upload / Paste G-Code */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileLoad(file);
            }}
            className={`rounded-lg border bg-white p-4 space-y-3 transition-colors ${
              isDragging ? 'border-[#C84B18] bg-[#FDF2ED]' : 'border-[#DCE2E8]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">ملف G-Code المصدر</span>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".nc,.tap,.gcode,.iso,.txt,.cnc"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileLoad(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-[#EEF1F4] hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  رفع ملف
                </button>
              </div>
            </div>

            <textarea
              dir="ltr"
              value={gcodeInput}
              onChange={(e) => onChangeGcode(e.target.value)}
              spellCheck={false}
              placeholder="Paste G-Code here (G0, G1, G2, G3, T1 M6, ...)"
              className="w-full h-44 px-3 py-2.5 text-xs font-mono leading-relaxed text-slate-800 bg-[#F8FAFC] border border-[#DCE2E8] rounded-md resize-y focus:outline-none focus:border-[#C84B18]"
            />
          </div>

          {/* Panel & Coordinate Settings */}
          <div className="rounded-lg border border-[#DCE2E8] bg-white p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">أبعاد اللوح وإعدادات TPA</span>
              <button
                type="button"
                onClick={handleAutoFitPanel}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#C84B18] hover:bg-[#FDF2ED] rounded-md transition-colors cursor-pointer"
                title="ضبط أبعاد اللوح DL×DH تلقائيًا لتلائم المسار"
              >
                <Maximize2 className="w-3 h-3" />
                ضبط تلقائي
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-600">الطول DL (مم)</span>
                <input
                  type="number"
                  dir="ltr"
                  value={settings.panelDL}
                  onChange={(e) => update('panelDL', Math.max(10, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md focus:outline-none focus:border-[#C84B18]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-600">العرض DH (مم)</span>
                <input
                  type="number"
                  dir="ltr"
                  value={settings.panelDH}
                  onChange={(e) => update('panelDH', Math.max(10, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md focus:outline-none focus:border-[#C84B18]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-600">السُمك DS (مم)</span>
                <input
                  type="number"
                  dir="ltr"
                  value={settings.panelDS}
                  onChange={(e) => update('panelDS', Math.max(1, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md focus:outline-none focus:border-[#C84B18]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-600">مرجع Z في ArtCAM</span>
                <select
                  value={settings.zOrigin}
                  onChange={(e) => update('zOrigin', e.target.value as TcnConversionSettings['zOrigin'])}
                  className="w-full px-2 py-1.5 text-xs border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                >
                  <option value="top">سطح اللوح (Z=0، سالب للقطع)</option>
                  <option value="bottom">قاعدة اللوح (Z=0 إلى DS)</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-600">وجه العمل</span>
                <select
                  value={settings.workSide}
                  onChange={(e) => update('workSide', e.target.value as TcnConversionSettings['workSide'])}
                  className="w-full px-2 py-1.5 text-xs font-mono border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                >
                  <option value="0">SIDE#0 (Main · KN-3713)</option>
                  <option value="1">SIDE#1 (Up)</option>
                  <option value="2">SIDE#2</option>
                  <option value="3">SIDE#3 (Front)</option>
                  <option value="4">SIDE#4 (Tail)</option>
                  <option value="5">SIDE#5 (Back)</option>
                  <option value="6">SIDE#6 (Head)</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-600">إزاحة X (مم)</span>
                <input
                  type="number"
                  dir="ltr"
                  value={settings.offsetX}
                  onChange={(e) => update('offsetX', Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md focus:outline-none focus:border-[#C84B18]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-600">إزاحة Y (مم)</span>
                <input
                  type="number"
                  dir="ltr"
                  value={settings.offsetY}
                  onChange={(e) => update('offsetY', Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md focus:outline-none focus:border-[#C84B18]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-600">رمز التقنية #205</span>
                <input
                  type="number"
                  dir="ltr"
                  value={settings.technologyCode}
                  onChange={(e) => update('technologyCode', Number(e.target.value) || 1002)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-[#DCE2E8] rounded-md focus:outline-none focus:border-[#C84B18]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-600">معالجة الأقواس G2/G3</span>
                <select
                  value={settings.arcHandling}
                  onChange={(e) =>
                    update('arcHandling', e.target.value as TcnConversionSettings['arcHandling'])
                  }
                  className="w-full px-2 py-1.5 text-xs border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                >
                  <option value="w2146_3pt">W#2146 (3 نقاط · KN-3713)</option>
                  <option value="linearize">تحويل لخطوط W#2201 (الأكثر أمانًا)</option>
                  <option value="native_w2101">W#2101 (مركز القوس)</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-600">إصدار ترويسة TCN</span>
                <select
                  value={settings.headerVersion}
                  onChange={(e) => {
                    const v = e.target.value as TcnConversionSettings['headerVersion'];
                    onChangeSettings({
                      ...settings,
                      headerVersion: v,
                      encoding: v === 'kn3713_2.7.15' ? 'utf16le' : 'utf8',
                      workSide: v === 'kn3713_2.7.15' ? '0' : '1',
                    });
                  }}
                  className="w-full px-2 py-1.5 text-xs font-mono border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                >
                  <option value="kn3713_2.7.15">02.00 / v2.7.15 (KN-3713)</option>
                  <option value="01.00_2.4.0">01.00 / v2.4.0</option>
                  <option value="01.00_2.0.0">01.00 / v2.0.0</option>
                  <option value="02.00_3.0.0">02.00 / v3.0.0</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-600">ترميز الملف عند التنزيل</span>
                <select
                  value={settings.encoding}
                  onChange={(e) =>
                    update('encoding', e.target.value as TcnConversionSettings['encoding'])
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                >
                  <option value="utf16le">UTF-16LE Unicode (KN-3713)</option>
                  <option value="utf8">UTF-8 / ANSI</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-600">الخانات العشرية</span>
                <select
                  value={settings.decimals}
                  onChange={(e) =>
                    update('decimals', Number(e.target.value) as TcnConversionSettings['decimals'])
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono border border-[#DCE2E8] rounded-md bg-white focus:outline-none focus:border-[#C84B18]"
                >
                  <option value={4}>4 خانات (KN-3713)</option>
                  <option value={3}>3 خانات</option>
                  <option value={2}>خانتان</option>
                </select>
              </label>
            </div>

            <div className="space-y-2 pt-1 text-xs text-slate-700 border-t border-[#EEF1F4]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.mirrorY}
                  onChange={(e) => update('mirrorY', e.target.checked)}
                  className="accent-[#C84B18]"
                />
                عكس محور Y (<span dir="ltr" className="font-mono text-[11px]">DH - Y</span>) لماكينات الصفر الخلفي
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.detectDrills}
                  onChange={(e) => update('detectDrills', e.target.checked)}
                  className="accent-[#C84B18]"
                />
                التعرف التلقائي على ثقوب الحفر العمودية (<span dir="ltr" className="font-mono text-[11px]">W#81</span>)
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.includeSpeedOverrides}
                  onChange={(e) => update('includeSpeedOverrides', e.target.checked)}
                  className="accent-[#C84B18]"
                />
                إضافة <span dir="ltr" className="font-mono text-[11px]">#2002 / #2005</span> داخل <span dir="ltr" className="font-mono text-[11px]">W#89</span> (غير مفعّل في ملفك)
              </label>
              {settings.includeSpeedOverrides && (
                <label className="flex items-center gap-2 cursor-pointer pr-5 text-slate-600">
                  <input
                    type="checkbox"
                    checked={settings.feedInMetersPerMin}
                    onChange={(e) => update('feedInMetersPerMin', e.target.checked)}
                    className="accent-[#C84B18]"
                  />
                  كتابة التغذية <span dir="ltr" className="font-mono text-[11px]">#2005</span> بوحدة م/دقيقة
                </label>
              )}
            </div>
          </div>

          {/* Diagnostics */}
          {result.diagnostics.length > 0 && (
            <div className="rounded-lg border border-[#DCE2E8] bg-white p-4 space-y-2">
              <div className="text-xs font-semibold text-slate-900">فحص الأمان والحدود</div>
              <ul className="space-y-2">
                {result.diagnostics.map((d, idx) => (
                  <li
                    key={idx}
                    className={`flex items-start gap-2 text-xs leading-relaxed p-2.5 rounded-md ${
                      d.level === 'error'
                        ? 'bg-red-50 text-red-900 border border-red-200'
                        : d.level === 'warning'
                        ? 'bg-amber-50 text-amber-900 border border-amber-200'
                        : 'bg-[#F8FAFC] text-slate-700 border border-[#DCE2E8]'
                    }`}
                  >
                    {d.level === 'error' ? (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-600" />
                    ) : d.level === 'warning' ? (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                    ) : (
                      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-500" />
                    )}
                    <span>{d.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Left Column: Summary Strip + 2D Canvas + .tcn Output */}
        <div className="xl:col-span-8 space-y-4">
          {/* Compact engineering summary row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 rounded-lg border border-[#DCE2E8] bg-white divide-x divide-x-reverse divide-[#EEF1F4]">
            <div className="p-3.5">
              <div className="text-[11px] text-slate-500">أبعاد اللوح DL × DH × DS</div>
              <div className="text-sm font-mono font-semibold text-slate-900 tabular-nums mt-0.5" dir="ltr">
                {settings.panelDL} × {settings.panelDH} × {settings.panelDS}
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-[11px] text-slate-500">العمليات المكتشفة</div>
              <div className="text-sm font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {result.stats.lineCount} خط · {result.stats.arcCount} قوس · {result.stats.drillCount} ثقب
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-[11px] text-slate-500">أقصى عمق قطع Z</div>
              <div className="text-sm font-mono font-semibold text-slate-900 tabular-nums mt-0.5" dir="ltr">
                {result.stats.isEmpty ? '0.00' : result.stats.minZ.toFixed(2)} mm
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-[11px] text-slate-500">طول مسار القطع</div>
              <div className="text-sm font-mono font-semibold text-slate-900 tabular-nums mt-0.5" dir="ltr">
                {(result.stats.totalCutDistanceMm / 1000).toFixed(2)} m
              </div>
            </div>
          </div>

          {/* 2D Toolpath Preview */}
          <ToolpathCanvas
            segments={result.segments}
            panelDL={settings.panelDL}
            panelDH={settings.panelDH}
            mirrorY={settings.mirrorY}
          />

          {/* Output View Toggle */}
          <div className="flex items-center justify-between gap-4">
            <div className="text-sm font-semibold text-slate-900">الناتج الجاهز لماكينة KDT / TPA</div>
            <div className="inline-flex items-center gap-1 p-1 bg-[#EEF1F4] rounded-md">
              <button
                type="button"
                onClick={() => setViewMode('tcn')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'tcn' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ملف .tcn فقط
              </button>
              <button
                type="button"
                onClick={() => setViewMode('compare')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'compare' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                مقارنة G-Code / TCN
              </button>
            </div>
          </div>

          {viewMode === 'tcn' ? (
            <CodeConsole
              title="ملف TPA Albatros / TpaCAD"
              filename={outputFilename}
              code={result.tcnCode}
              language="tcn"
              crlf={true}
              encoding={settings.encoding}
              maxHeightClass="max-h-[420px]"
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <CodeConsole
                title="المصدر (ArtCAM G-Code)"
                filename={`${loadedFileName}.nc`}
                code={gcodeInput || '; Empty'}
                language="gcode"
                crlf={true}
                encoding="utf8"
                maxHeightClass="max-h-[420px]"
              />
              <CodeConsole
                title="الناتج (TPA .tcn)"
                filename={outputFilename}
                code={result.tcnCode}
                language="tcn"
                crlf={true}
                encoding={settings.encoding}
                maxHeightClass="max-h-[420px]"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
