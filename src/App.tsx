import { useCallback, useEffect, useState } from 'react';
import { Header, WorkspaceTab } from './components/Header';
import { DesktopSandbox } from './components/DesktopSandbox';
import { BindingsConfigurator } from './components/BindingsConfigurator';
import { KeyboardConfigurator } from './components/KeyboardConfigurator';
import { WindowsExportView } from './components/WindowsExportView';
import { ControllerConfig, DEFAULT_CONFIG } from './types/controller';
import { getExportBundleFiles } from './utils/windowsCodeGen';
import { createZipBlob } from './utils/zipBuilder';

const STORAGE_KEY = 'padmouse_config_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('sandbox');
  const [config, setConfig] = useState<ControllerConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          bindings: {
            ...DEFAULT_CONFIG.bindings,
            ...(parsed.bindings ?? {}),
          },
        };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_CONFIG;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage errors
    }
  }, [config]);

  const handleDownloadBundle = useCallback(() => {
    const files = getExportBundleFiles(config);
    const zipBlob = createZipBlob(
      files.map((f) => ({ filename: f.filename, content: f.content }))
    );
    const url = URL.createObjectURL(zipBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'PadMouse-Windows.zip';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [config]);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onDownloadBundle={handleDownloadBundle}
      />

      <main className="flex-1">
        {activeTab === 'sandbox' && <DesktopSandbox config={config} />}
        {activeTab === 'bindings' && (
          <BindingsConfigurator config={config} onChange={setConfig} />
        )}
        {activeTab === 'keyboard' && (
          <KeyboardConfigurator config={config} onChange={setConfig} />
        )}
        {activeTab === 'export' && (
          <WindowsExportView config={config} onDownloadZip={handleDownloadBundle} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>PadMouse · Native Windows XInput &amp; On-Screen Keyboard Builder</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('export')}
              className="hover:text-slate-900 transition-colors"
            >
              Windows Build Instructions
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleDownloadBundle}
              className="font-medium text-[#107C10] hover:underline"
            >
              Export PadMouse-Windows.zip
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
