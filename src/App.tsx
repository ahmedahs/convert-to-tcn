import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  DEFAULT_POST_CONFIG,
  DEFAULT_TCN_SETTINGS,
  DEFAULT_TOOL_TABLE,
  MACHINE_PRESETS,
  SAMPLE_GCODES,
} from './data/presets';
import { downloadTextFile, generateArtcamConFile } from './lib/postProcessor';
import { PostProcessorConfig, TcnConversionSettings, ToolMapping } from './types/cnc';
import { PostProcessorBuilder } from './components/PostProcessorBuilder';
import { GcodeConverter } from './components/GcodeConverter';
import { ToolTableView } from './components/ToolTableView';
import { SetupGuideView } from './components/SetupGuideView';

type ActiveTab = 'builder' | 'converter' | 'tools' | 'guide';

const STORAGE_TOOLS_KEY = 'kdt_tpa_tools_v2';
const STORAGE_POST_KEY = 'kdt_tpa_post_config_v2';

function loadStoredTools(): ToolMapping[] {
  try {
    const raw = localStorage.getItem(STORAGE_TOOLS_KEY);
    if (!raw) return DEFAULT_TOOL_TABLE;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_TOOL_TABLE;
  } catch {
    return DEFAULT_TOOL_TABLE;
  }
}

function loadStoredPostConfig(): PostProcessorConfig {
  try {
    const raw = localStorage.getItem(STORAGE_POST_KEY);
    if (!raw) return DEFAULT_POST_CONFIG;
    return { ...DEFAULT_POST_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_POST_CONFIG;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('builder');
  const [activePresetId, setActivePresetId] = useState<string>(MACHINE_PRESETS[0].id);
  const [postConfig, setPostConfig] = useState<PostProcessorConfig>(loadStoredPostConfig);
  const [tools, setTools] = useState<ToolMapping[]>(loadStoredTools);
  const [gcodeInput, setGcodeInput] = useState<string>(SAMPLE_GCODES[0].code);
  const [tcnSettings, setTcnSettings] = useState<TcnConversionSettings>({
    ...DEFAULT_TCN_SETTINGS,
    programComment: SAMPLE_GCODES[0].title,
    panelDL: SAMPLE_GCODES[0].suggestedDL,
    panelDH: SAMPLE_GCODES[0].suggestedDH,
    panelDS: SAMPLE_GCODES[0].suggestedDS,
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TOOLS_KEY, JSON.stringify(tools));
    } catch {
      // ignore storage quota errors
    }
  }, [tools]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_POST_KEY, JSON.stringify(postConfig));
    } catch {
      // ignore storage quota errors
    }
  }, [postConfig]);

  const handleSelectPreset = (presetId: string) => {
    const preset = MACHINE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(presetId);
    setPostConfig((prev) => ({
      ...prev,
      ...preset.configPatch,
    }));
  };

  const handleDownloadCon = () => {
    const code = generateArtcamConFile(postConfig, tools);
    const filename = `${postConfig.profileName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'KDT_TPA'}.con`;
    downloadTextFile(filename, code, postConfig.lineEnding === 'crlf');
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'builder', label: 'منشئ البوست' },
    { id: 'converter', label: 'محول TCN' },
    { id: 'tools', label: 'جدول الأدوات' },
    { id: 'guide', label: 'دليل الربط' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7F9] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#DCE2E8]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6 sm:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('builder')}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C84B18] rounded"
          >
            جسر KDT–ArtCAM
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6" aria-label="التنقل الرئيسي">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C84B18] ${
                    isActive
                      ? 'border-[#C84B18] text-[#C84B18]'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={handleDownloadCon}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#C84B18] hover:bg-[#AD3F12] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#C84B18]"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>تنزيل .con</span>
          </button>
        </div>

        {/* Mobile navigation row */}
        <nav
          className="flex md:hidden items-center gap-1 px-4 pb-2 overflow-x-auto"
          aria-label="التنقل للهاتف"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#FDF2ED] text-[#C84B18]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'builder' && (
          <PostProcessorBuilder
            config={postConfig}
            activePresetId={activePresetId}
            tools={tools}
            onChangeConfig={(next) => {
              setPostConfig(next);
              setActivePresetId('custom');
            }}
            onSelectPreset={handleSelectPreset}
            onOpenConverter={() => setActiveTab('converter')}
          />
        )}

        {activeTab === 'converter' && (
          <GcodeConverter
            gcodeInput={gcodeInput}
            settings={tcnSettings}
            tools={tools}
            onChangeGcode={setGcodeInput}
            onChangeSettings={setTcnSettings}
          />
        )}

        {activeTab === 'tools' && (
          <ToolTableView
            tools={tools}
            onChangeTools={setTools}
            onResetDefaults={() => setTools(DEFAULT_TOOL_TABLE)}
          />
        )}

        {activeTab === 'guide' && <SetupGuideView />}
      </main>

      {/* Quiet minimal footer */}
      <footer className="border-t border-[#DCE2E8] bg-white">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>جسر KDT–ArtCAM · أداة معالجة وتحويل محلية داخل المتصفح</span>
          <span>اختبر دائمًا أي ملف .tcn في الهواء (Air Cut) وداخل TpaCAD قبل القطع الفعلي</span>
        </div>
      </footer>
    </div>
  );
}
