import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  Layers,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { DesignVersion, IntegrationStatus } from '../types';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface SettingsViewProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  designVersion: DesignVersion;
  onChangeDesignVersion: (version: DesignVersion) => void;
  showPreviewStates: boolean;
  onChangeShowPreviewStates: (show: boolean) => void;
  integrationStatus: IntegrationStatus;
  checkingStatus: boolean;
  onRefreshStatus: () => void;
  onExportWorkspace: () => void;
  onImportWorkspace: (rawJson: string) => { ok: boolean; message: string };
  onResetWorkspace: () => void;
}

export function SettingsView({
  lang,
  onChangeLang,
  designVersion,
  onChangeDesignVersion,
  showPreviewStates,
  onChangeShowPreviewStates,
  integrationStatus,
  checkingStatus,
  onRefreshStatus,
  onExportWorkspace,
  onImportWorkspace,
  onResetWorkspace,
}: SettingsViewProps) {
  const s = TRANSLATIONS[lang].settings;
  const v2 = TRANSLATIONS[lang].v2;
  const pro = TRANSLATIONS[lang].pro;

  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = onImportWorkspace(content);
      setImportFeedback(result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Design version comparison card (V1 vs V2) */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-1 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {v2.designCardTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {v2.designCardDesc}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label={v2.designCardTitle}
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md shrink-0"
          >
            <button
              type="button"
              onClick={() => onChangeDesignVersion('v1')}
              aria-pressed={designVersion === 'v1'}
              className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                designVersion === 'v1'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {v2.v1Label}
            </button>
            <button
              type="button"
              onClick={() => onChangeDesignVersion('v2')}
              aria-pressed={designVersion === 'v2'}
              className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                designVersion === 'v2'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {v2.v2Label}
            </button>
            <button
              type="button"
              onClick={() => onChangeDesignVersion('v3')}
              aria-pressed={designVersion === 'v3'}
              className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                designVersion === 'v3'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {pro.v3Label}
            </button>
          </div>
        </div>

        {designVersion !== 'v1' && (
          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <Eye className="w-4 h-4 text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {v2.previewStatesTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {v2.previewStatesDesc}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md shrink-0">
              <button
                type="button"
                onClick={() => onChangeShowPreviewStates(false)}
                aria-pressed={!showPreviewStates}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  !showPreviewStates
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {v2.previewStatesOff}
              </button>
              <button
                type="button"
                onClick={() => onChangeShowPreviewStates(true)}
                aria-pressed={showPreviewStates}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  showPreviewStates
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {v2.previewStatesOn}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Simple Connections Card — no password or token fields */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {s.connectionsTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {s.connectionsDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshStatus}
            disabled={checkingStatus}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
            {s.checkBtn}
          </button>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {s.jiraTitle}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 ${
                integrationStatus.jira.configured
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {integrationStatus.jira.configured ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {s.connected}
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5" />
                  {s.notConnected}
                </>
              )}
            </span>
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {s.bitbucketTitle}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 ${
                integrationStatus.bitbucket.configured
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {integrationStatus.bitbucket.configured ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {s.connected}
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5" />
                  {s.notConnected}
                </>
              )}
            </span>
          </div>
        </div>
      </section>

      {/* Language preference */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {s.languageTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{s.languageDesc}</p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
          <button
            type="button"
            onClick={() => onChangeLang('fr')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              lang === 'fr'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {s.frenchLabel}
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('en')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              lang === 'en'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {s.englishLabel}
          </button>
        </div>
      </section>

      {/* Local Data Backup & Reset */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {s.localDataTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{s.localDataDesc}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onExportWorkspace}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {s.exportBtn}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            {s.importBtn}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileSelected}
            className="hidden"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {s.resetBtn}
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetWorkspace();
                  setConfirmReset(false);
                }}
                className="px-3.5 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {s.confirmResetBtn}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
              >
                {s.cancelBtn}
              </button>
            </div>
          )}
        </div>

        {importFeedback && (
          <p
            role="status"
            className={`text-xs ${
              importFeedback.ok
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {importFeedback.message}
          </p>
        )}
      </section>
    </div>
  );
}
