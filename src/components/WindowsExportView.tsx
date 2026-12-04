import { useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderArchive, Terminal } from 'lucide-react';
import { ControllerConfig } from '../types/controller';
import { getExportBundleFiles } from '../utils/windowsCodeGen';

interface WindowsExportViewProps {
  config: ControllerConfig;
  onDownloadZip: () => void;
}

export function WindowsExportView({ config, onDownloadZip }: WindowsExportViewProps) {
  const files = getExportBundleFiles(config);
  const [selectedFilename, setSelectedFilename] = useState<string>(files[0].filename);
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  const activeFile = files.find((f) => f.filename === selectedFilename) ?? files[0];

  const handleCopy = async (filename: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedFile(filename);
      setTimeout(() => setCopiedFile(null), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownloadSingle = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-label="Windows desktop application export" className="mx-auto max-w-[1440px] px-6 py-6">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Build &amp; Run on Windows 10 / 11
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Download the pre-configured Windows package containing native XInput controller polling, Win32 SendInput mouse control, and the non-activating Select-triggered On-Screen Keyboard.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 rounded-lg bg-[#107C10] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D660D] whitespace-nowrap shrink-0"
        >
          <FolderArchive className="h-4 w-4" aria-hidden="true" />
          Download PadMouse-Windows.zip
        </button>
      </div>

      {/* 3-step native build guide */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold text-[#107C10]">01. Extract Package</div>
          <h2 className="mt-1 font-display text-sm font-semibold text-slate-900">
            Unzip on your Windows PC
          </h2>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            Extract <span className="font-mono text-slate-800">PadMouse-Windows.zip</span> to any folder (for example <span className="font-mono text-slate-800">C:\Tools\PadMouse</span>).
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold text-[#107C10]">02. Compile &amp; Launch</div>
          <h2 className="mt-1 font-display text-sm font-semibold text-slate-900">
            Double-click Build_and_Run.bat
          </h2>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            Uses Windows&apos; built-in .NET <span className="font-mono text-slate-800">csc.exe</span> compiler to build a standalone <span className="font-mono text-slate-800">PadMouse.exe</span> in 1 second—no Visual Studio or downloads required.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold text-[#107C10]">03. Control Desktop</div>
          <h2 className="mt-1 font-display text-sm font-semibold text-slate-900">
            Move with Stick, Type with Select
          </h2>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            PadMouse runs in your Windows System Tray. Press <span className="font-semibold text-slate-800">Select (View)</span> anytime to toggle the floating small keyboard without stealing focus.
          </p>
        </div>
      </div>

      {/* Generated Files Explorer & Code Viewer */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-2.5">
          {files.map((file) => {
            const isSelected = file.filename === activeFile.filename;
            return (
              <button
                key={file.filename}
                type="button"
                onClick={() => setSelectedFilename(file.filename)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-[#107C10] bg-white ring-1 ring-[#107C10]'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-slate-900">
                    {file.filename.endsWith('.bat') ? (
                      <Terminal className="h-3.5 w-3.5 text-[#107C10]" aria-hidden="true" />
                    ) : (
                      <FileCode2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    )}
                    {file.label}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-500">
                    {file.content.split('\n').length} lines
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  {file.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 flex flex-col rounded-xl border border-slate-200 bg-[#0F172A] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#1E293B] px-4 py-2.5">
            <span className="font-mono text-xs font-medium text-slate-200">
              {activeFile.filename}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(activeFile.filename, activeFile.content)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                {copiedFile === activeFile.filename ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleDownloadSingle(activeFile.filename, activeFile.content)}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-600"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download File</span>
              </button>
            </div>
          </div>
          <pre className="max-h-[540px] overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
