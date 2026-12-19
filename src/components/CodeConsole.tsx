import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { FileEncodingMode } from '../types/cnc';
import { downloadTextFile } from '../lib/postProcessor';

interface CodeConsoleProps {
  title: string;
  filename: string;
  code: string;
  language: 'con' | 'tcn' | 'gcode';
  crlf?: boolean;
  encoding?: FileEncodingMode;
  maxHeightClass?: string;
}

function renderColoredLine(line: string, language: CodeConsoleProps['language']): React.ReactNode {
  const trimmed = line.trim();
  if (!trimmed) return '\u00A0';

  if (language === 'con') {
    if (trimmed.startsWith(';')) {
      return <span className="text-slate-400">{line}</span>;
    }
    const eqIdx = line.indexOf('=');
    if (eqIdx !== -1) {
      const key = line.slice(0, eqIdx);
      const val = line.slice(eqIdx + 1);
      return (
        <>
          <span className="text-sky-300 font-medium">{key}</span>
          <span className="text-slate-400">=</span>
          <span className="text-amber-200">{val}</span>
        </>
      );
    }
    return <span className="text-slate-200">{line}</span>;
  }

  if (language === 'tcn') {
    if (trimmed.startsWith('$=') || trimmed.startsWith("'")) {
      return <span className="text-slate-400">{line}</span>;
    }
    if (trimmed.startsWith('TPA\\')) {
      return <span className="text-orange-300 font-semibold">{line}</span>;
    }
    if (
      trimmed.startsWith('::') ||
      trimmed.startsWith('SIDE#') ||
      trimmed === '}SIDE' ||
      /^(EXE|OFFS|VARV|VAR|SPEC|INFO|OPTI|LINK)\{$/.test(trimmed) ||
      /^\}(EXE|OFFS|VARV|VAR|SPEC|INFO|OPTI|LINK)$/.test(trimmed)
    ) {
      return <span className="text-emerald-300 font-medium">{line}</span>;
    }
    if (trimmed.startsWith('W#89')) {
      return (
        <>
          <span className="text-orange-300 font-semibold">W#89</span>
          <span className="text-slate-200">{line.slice(line.indexOf('W#89') + 4)}</span>
        </>
      );
    }
    if (trimmed.startsWith('W#81')) {
      return (
        <>
          <span className="text-cyan-300 font-semibold">W#81</span>
          <span className="text-slate-200">{line.slice(line.indexOf('W#81') + 4)}</span>
        </>
      );
    }
    if (trimmed.startsWith('W#2101') || trimmed.startsWith('W#2146')) {
      const len = 6;
      return (
        <>
          <span className="text-amber-300 font-semibold">{trimmed.slice(0, len)}</span>
          <span className="text-slate-200">{line.slice(len)}</span>
        </>
      );
    }
    if (trimmed.startsWith('W#2201') || trimmed.startsWith('W#2216')) {
      const len = 6;
      return (
        <>
          <span className="text-sky-300 font-medium">{trimmed.slice(0, len)}</span>
          <span className="text-slate-200">{line.slice(len)}</span>
        </>
      );
    }
    return <span className="text-slate-300">{line}</span>;
  }

  // gcode
  if (trimmed.startsWith(';') || trimmed.startsWith('(')) {
    return <span className="text-slate-400">{line}</span>;
  }
  return <span className="text-slate-200">{line}</span>;
}

export const CodeConsole: React.FC<CodeConsoleProps> = ({
  title,
  filename,
  code,
  language,
  crlf = true,
  encoding = 'utf8',
  maxHeightClass = 'max-h-[540px]',
}) => {
  const [copied, setCopied] = useState(false);

  const lines = useMemo(() => code.split(/\r?\n/), [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0F172A] text-slate-100 overflow-hidden flex flex-col">
      <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[#162032] border-b border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-slate-200 truncate">{title}</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-xs font-mono text-slate-400 tabular-nums whitespace-nowrap shrink-0" dir="ltr">
            {filename}
          </span>
          <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-xs font-mono text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            {lines.length} سطر
          </span>
          {encoding === 'utf16le' && (
            <>
              <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
              <span className="hidden sm:inline text-xs font-mono text-emerald-300 whitespace-nowrap shrink-0" dir="ltr">
                UTF-16LE
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'تم النسخ' : 'نسخ'}
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile(filename, code, crlf, encoding)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#C84B18] hover:bg-[#AD3F12] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          >
            <Download className="w-3.5 h-3.5" />
            تنزيل
          </button>
        </div>
      </div>

      <div className={`overflow-auto code-scroll p-4 ${maxHeightClass}`} dir="ltr">
        <pre className="font-mono text-[12.5px] leading-[1.65] text-left m-0">
          <code>
            {lines.map((line, idx) => (
              <div key={idx} className="flex">
                <span className="select-none w-10 pr-4 text-right text-slate-500 tabular-nums shrink-0">
                  {idx + 1}
                </span>
                <span className="whitespace-pre">{renderColoredLine(line, language)}</span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
};
