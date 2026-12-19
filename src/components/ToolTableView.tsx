import React from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { ToolCategory, ToolMapping } from '../types/cnc';

interface ToolTableViewProps {
  tools: ToolMapping[];
  onChangeTools: (next: ToolMapping[]) => void;
  onResetDefaults: () => void;
}

const CATEGORY_LABELS: Record<ToolCategory, string> = {
  endmill: 'قص مستقيم',
  vbit: 'حرف V / نقش',
  drill: 'تثقيب عمودي',
  ballnose: 'كرة (Ball Nose)',
  surfacing: 'مسح السطح',
};

export const ToolTableView: React.FC<ToolTableViewProps> = ({
  tools,
  onChangeTools,
  onResetDefaults,
}) => {
  const updateTool = <K extends keyof ToolMapping>(
    id: string,
    key: K,
    value: ToolMapping[K]
  ) => {
    onChangeTools(tools.map((t) => (t.id === id ? { ...t, [key]: value } : t)));
  };

  const handleAddTool = () => {
    const nextArtcam =
      tools.length > 0 ? Math.max(...tools.map((t) => t.artcamToolNumber)) + 1 : 1;
    const nextTpa =
      tools.length > 0 ? Math.max(...tools.map((t) => t.tpaToolNumber)) + 1 : 101;
    const newTool: ToolMapping = {
      id: `tool-${Date.now()}`,
      artcamToolNumber: nextArtcam,
      tpaToolNumber: nextTpa,
      name: `أداة جديدة T${nextArtcam}`,
      category: 'endmill',
      diameter: 6,
      spindleRpm: 18000,
      feedRate: 5000,
      plungeRate: 1800,
      compensationCode: 0,
      notes: '',
    };
    onChangeTools([...tools, newTool]);
  };

  const handleDeleteTool = (id: string) => {
    onChangeTools(tools.filter((t) => t.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            جدول مطابقة الأدوات (ArtCAM ↔ TPA)
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            اربط رقم كل ريشة داخل ArtCAM (<span dir="ltr" className="font-mono">T#</span>) برقمها الفعلي داخل مخزن أدوات ماكينة KDT بنظام TPA (<span dir="ltr" className="font-mono">#201</span>). تُطبَّق التعديلات فورًا داخل ملف <span dir="ltr" className="font-mono">.con</span> ومحول <span dir="ltr" className="font-mono">.tcn</span> وتُحفظ تلقائيًا في متصفحك.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-[#DCE2E8] hover:bg-slate-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            استعادة الافتراضي
          </button>
          <button
            type="button"
            onClick={handleAddTool}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#C84B18] hover:bg-[#AD3F12] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            إضافة أداة
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-[#DCE2E8] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse min-w-[860px]">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#DCE2E8] text-xs font-semibold text-slate-600">
                <th className="py-3 px-3 whitespace-nowrap">رقم ArtCAM</th>
                <th className="py-3 px-3 whitespace-nowrap">رقم TPA (#201)</th>
                <th className="py-3 px-3 whitespace-nowrap">اسم الأداة</th>
                <th className="py-3 px-3 whitespace-nowrap">النوع</th>
                <th className="py-3 px-3 whitespace-nowrap">القطر (مم)</th>
                <th className="py-3 px-3 whitespace-nowrap">السرعة RPM</th>
                <th className="py-3 px-3 whitespace-nowrap">التغذية مم/د</th>
                <th className="py-3 px-3 whitespace-nowrap">التعويض #203</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F4] text-xs">
              {tools.map((tool) => (
                <tr key={tool.id} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      min={1}
                      dir="ltr"
                      value={tool.artcamToolNumber}
                      onChange={(e) =>
                        updateTool(tool.id, 'artcamToolNumber', Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-16 px-2 py-1.5 font-mono tabular-nums border border-[#DCE2E8] rounded bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      min={1}
                      dir="ltr"
                      value={tool.tpaToolNumber}
                      onChange={(e) =>
                        updateTool(tool.id, 'tpaToolNumber', Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-20 px-2 py-1.5 font-mono tabular-nums border border-[#DCE2E8] rounded bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="text"
                      value={tool.name}
                      onChange={(e) => updateTool(tool.id, 'name', e.target.value)}
                      className="w-full min-w-[180px] px-2.5 py-1.5 border border-[#DCE2E8] rounded bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <select
                      value={tool.category}
                      onChange={(e) =>
                        updateTool(tool.id, 'category', e.target.value as ToolCategory)
                      }
                      className="px-2 py-1.5 border border-[#DCE2E8] rounded bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                    >
                      {(Object.keys(CATEGORY_LABELS) as ToolCategory[]).map((cat) => (
                        <option key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      step="0.5"
                      min={0.5}
                      dir="ltr"
                      value={tool.diameter}
                      onChange={(e) =>
                        updateTool(tool.id, 'diameter', Math.max(0.1, Number(e.target.value) || 1))
                      }
                      className="w-16 px-2 py-1.5 font-mono tabular-nums border border-[#DCE2E8] rounded bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      step={500}
                      min={500}
                      dir="ltr"
                      value={tool.spindleRpm}
                      onChange={(e) =>
                        updateTool(tool.id, 'spindleRpm', Math.max(500, Number(e.target.value) || 1000))
                      }
                      className="w-20 px-2 py-1.5 font-mono tabular-nums border border-[#DCE2E8] rounded bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      step={100}
                      min={100}
                      dir="ltr"
                      value={tool.feedRate}
                      onChange={(e) =>
                        updateTool(tool.id, 'feedRate', Math.max(100, Number(e.target.value) || 1000))
                      }
                      className="w-20 px-2 py-1.5 font-mono tabular-nums border border-[#DCE2E8] rounded bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <select
                      value={tool.compensationCode}
                      onChange={(e) =>
                        updateTool(tool.id, 'compensationCode', Number(e.target.value))
                      }
                      className="px-2 py-1.5 border border-[#DCE2E8] rounded bg-white text-slate-900 focus:outline-none focus:border-[#C84B18]"
                    >
                      <option value={0}>0 · منتصف</option>
                      <option value={1}>1 · يمين</option>
                      <option value={2}>2 · يسار</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleDeleteTool(tool.id)}
                      className="inline-flex items-center justify-center w-8 h-8 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      aria-label={`حذف ${tool.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {tools.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-sm text-slate-500">
                    لا توجد أدوات مسجلة. اضغط على «إضافة أداة» لتعريف أول ريشة.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-slate-500 leading-relaxed">
        ملاحظة مهمة: إذا كنت تستخدم مثاقب رأس التثقيب المتعدد في ماكينات KDT (مثل 101–112 للبنط العمودية أو 301–302 لبنط المفصلات)، فراجع أرقامها الفعلية في شاشة <strong>Tools</strong> داخل برنامج TpaCAD وطابقها مع عمود <strong>رقم TPA (#201)</strong> أعلاه قبل تشغيل أي ملف.
      </p>
    </div>
  );
};
