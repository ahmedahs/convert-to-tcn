import React from 'react';
import { ShieldAlert } from 'lucide-react';

export const SetupGuideView: React.FC = () => {
  return (
    <div className="space-y-10 max-w-5xl">
      {/* Direct factual answer */}
      <section className="space-y-3">
        <p className="text-xs font-medium text-[#C84B18]">الإجابة الفنية المباشرة</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight [text-wrap:balance]">
          كيف تربط برنامج ArtCAM بماكينة KDT العاملة بنظام TPA؟
        </h1>
        <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-3xl">
          نظام <strong>TPA Albatros / TpaCAD</strong> يعتمد صيغة ملفات خاصة (<span dir="ltr" className="font-mono text-slate-800">.tcn</span>) تصف أبعاد اللوح والأوجه والعمليات بكتل برمجية مثل <span dir="ltr" className="font-mono text-slate-800">W#89</span> و <span dir="ltr" className="font-mono text-slate-800">W#2201</span>، لذلك لا يتعرف افتراضيًا على مخرجات ArtCAM القياسية ولا يرتبط مباشرة بالكابل مع ArtCAM. الحل العملي في المصانع يتم بإحدى طريقتين:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="rounded-lg border border-[#DCE2E8] bg-white p-5 space-y-2">
            <div className="text-sm font-semibold text-slate-900">
              1. الطريقة الأضمن: ملف <span dir="ltr" className="font-mono">.con</span> + محول <span dir="ltr" className="font-mono">.tcn</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              تُصدّر المسار من ArtCAM باستخدام بوست <span dir="ltr" className="font-mono">KDT_TPA_ISO_mm.con</span> (كود قياسي <span dir="ltr" className="font-mono">.nc</span>)، ثم ترفعه في تبويب <strong>محول G-Code إلى TCN</strong> هنا ليحسب لك أبعاد اللوح <span dir="ltr" className="font-mono">DL/DH/DS</span> ويحوّل الأقواس والثقوب والأدوات إلى ملف <span dir="ltr" className="font-mono">.tcn</span> نظيف تنقله بالفلاش USB إلى الماكينة.
            </p>
          </div>
          <div className="rounded-lg border border-[#DCE2E8] bg-white p-5 space-y-2">
            <div className="text-sm font-semibold text-slate-900">
              2. استيراد ISO مباشر (لبعض إصدارات KDT)
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              بعض ماكينات KDT الحديثة (خصوصًا طرازات Nesting) تحتوي وحدة <strong>Import ISO / G-Code</strong> داخل TpaCAD أو تعمل بنظام هجين Syntec/Osai. في هذه الحالة يكفي تثبيت ملف <span dir="ltr" className="font-mono">.con</span> وحفظ الملف بامتداد <span dir="ltr" className="font-mono">.nc</span> أو <span dir="ltr" className="font-mono">.iso</span> وتشغيله مباشرة.
            </p>
          </div>
        </div>
      </section>

      {/* Installation Steps */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">خطوات تثبيت ملف Post Processor في ArtCAM</h2>
        <div className="rounded-lg border border-[#DCE2E8] bg-white divide-y divide-[#EEF1F4]">
          {[
            {
              step: '01',
              title: 'تنزيل ملف .con من تبويب «منشئ البوست»',
              desc: 'اختر نموذج ماكينتك (مثل KN-3710D أو KN-2709)، وتأكد من وضع ISO G-Code، ثم اضغط زر تنزيل ملف .con.',
            },
            {
              step: '02',
              title: 'نسخ الملف داخل مجلد postp في ArtCAM',
              desc: 'افتح المسار C:\\Program Files\\Autodesk\\ArtCAM [الإصدار]\\postp\\ (أو C:\\Program Files\\ArtCAM [الإصدار]\\postp\\ للإصدارات الأقدم مثل 2008/2011) وألصق ملف .con بداخله.',
            },
            {
              step: '03',
              title: 'إعادة تشغيل ArtCAM واختيار البوست عند الحفظ',
              desc: 'بعد فتح التصميم وحساب مسار الأداة (Toolpath)، اضغط Save Toolpath ثم اختر KDT CNC (TPA Controller) - Metric ISO (.nc) من القائمة المنسدلة.',
            },
            {
              step: '04',
              title: 'التحويل إلى .tcn والتحقق من المسار',
              desc: 'ارفع ملف .nc داخل تبويب «محول G-Code إلى TCN»، واضبط أبعاد اللوح DL × DH × DS ومرجع Z، وراجع المحاكاة ثنائية الأبعاد ثم نزّل ملف .tcn وانقله إلى مجلد برامج TpaCAD على الماكينة.',
            },
          ].map((item) => (
            <div key={item.step} className="p-4 sm:p-5 flex items-start gap-4">
              <span className="font-mono font-bold text-sm text-[#C84B18] tabular-nums shrink-0 mt-0.5">
                {item.step}
              </span>
              <div className="space-y-1">
                <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Safety Checklist */}
      <section className="rounded-lg border border-amber-200 bg-amber-50 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-amber-950">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
          قائمة الأمان الإلزامية قبل قطع أول لوح حقيقي
        </div>
        <ul className="space-y-2 text-xs sm:text-sm text-amber-950 leading-relaxed list-disc pr-5">
          <li>نفّذ أول تجربة <strong>في الهواء (Air Cut)</strong> برفع محور Z بمقدار +50 مم فوق الطاولة للتأكد من اتجاه الحركة وعدم حدوث تصادم.</li>
          <li>تأكد من فتح الملف داخل <strong>TpaCAD</strong> أولًا للتحقق من أن اللوح والأقواس والثقوب تظهر في مكانها الصحيح وبدون رسائل خطأ في الصيغة.</li>
          <li>قلّل سرعة التغذية (Feed Override) إلى <strong>25%–30%</strong> عند أول تشغيل حقيقي مع إبقاء يدك قريبة من زر إيقاف الطوارئ.</li>
          <li>تطابق <strong>رقم الأداة #201</strong> مع رقم الريشة الفعلي في مخزن الماكينة يمنع تشغيل بنطة مفصلات 35 مم بسرعة ريشة قص 6 مم.</li>
        </ul>
      </section>

      {/* Troubleshooting Table */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">حل أشهر مشاكل الربط بين ArtCAM و TPA</h2>
        <div className="rounded-lg border border-[#DCE2E8] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#DCE2E8] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">المشكلة الظاهرة على الماكينة</th>
                  <th className="py-3 px-4">السبب المعتاد</th>
                  <th className="py-3 px-4">الحل داخل الأداة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F4] text-xs sm:text-[13px] text-slate-700">
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">رسالة خطأ عند قراءة الأقواس W#2101</td>
                  <td className="py-3 px-4">اختلاف صيغة مركز القوس (#31/#32) بين إصدارات TPA</td>
                  <td className="py-3 px-4">غيّر خيار «معالجة الأقواس» في المحول إلى <strong>تحويل لخطوط W#2201</strong>.</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">الشكل يظهر مقلوبًا عموديًا على الطاولة</td>
                  <td className="py-3 px-4">صفر Y في الماكينة بالخلف بينما ArtCAM يبدأ من الأمام</td>
                  <td className="py-3 px-4">فعّل خيار <strong>عكس محور Y (DH - Y)</strong> في المحول.</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">الريشة تحفر في الهواء أو تنزل بعمق زائد</td>
                  <td className="py-3 px-4">اختلاف مرجع Z (أعلى اللوح مقابل قاعدة السبوّرد)</td>
                  <td className="py-3 px-4">طابق خيار <strong>مرجع Z</strong> مع إعداد Material Setup داخل ArtCAM.</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">رفض ملف .tcn بسبب «خارج حدود اللوح»</td>
                  <td className="py-3 px-4">وجود إحداثيات سالبة أو أبعاد DL/DH أصغر من المسار</td>
                  <td className="py-3 px-4">اضغط زر <strong>ضبط تلقائي</strong> بجانب أبعاد اللوح في المحول.</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-900">السرعة #2005 بطيئة جدًا أو سريعة جدًا</td>
                  <td className="py-3 px-4">بعض إصدارات TpaCAD تقرأ #2005 بـ م/دقيقة وأخرى بـ مم/دقيقة</td>
                  <td className="py-3 px-4">بدّل خيار <strong>كتابة التغذية #2005 بوحدة م/دقيقة</strong> حسب ما تقرأه ماكينتك.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Opcode reference */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">مرجع رموز ملف TPA (.tcn) المستخدمة</h2>
        <div className="rounded-lg border border-[#DCE2E8] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#DCE2E8] text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">الرمز</th>
                  <th className="py-2.5 px-4">الوظيفة داخل TpaCAD / KDT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F4] text-xs sm:text-[13px] text-slate-700">
                {[
                  ['DL / DH / DS', 'أبعاد اللوح الخام: الطول (X)، العرض (Y)، السُمك (Z) بالمليمتر'],
                  ['SIDE#1', 'وجه التشغيل (1 = الوجه العلوي للّوح، 2 = السفلي، 3–6 = الجوانب)'],
                  ['W#89 { ::WTs ... }W', 'رأس بداية مسار تفريز: نقطة الدخول، رقم الأداة #201، السرعة #2002، والتغذية #2005'],
                  ['W#2201 { ::WTl ... }W', 'حركة قطع مستقيمة إلى الإحداثيات #1 (X) و #2 (Y) والعمق #3 (Z)'],
                  ['W#2101 { ::WTa ... }W', 'حركة قوس دائري مع مركز القوس #31/#32 ونصف القطر #34 واتجاه الدوران #2001'],
                  ['W#81 { ::WTp ... }W', 'دورة تثقيب عمودي عند #1 (X) و #2 (Y) بعمق #3 وقطر مثقب #1002'],
                  ['#201 / #203 / #205', 'رقم الأداة / تعويض المسار (0 منتصف، 1 يمين، 2 يسار) / نوع التقنية'],
                  ['#8015=0', 'نظام إحداثيات مطلق (Absolute) مطابق لـ G90'],
                ].map(([code, desc]) => (
                  <tr key={code}>
                    <td className="py-2.5 px-4 font-mono text-xs font-semibold text-[#C84B18] whitespace-nowrap" dir="ltr">
                      {code}
                    </td>
                    <td className="py-2.5 px-4">{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
