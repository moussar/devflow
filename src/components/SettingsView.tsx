import { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { IntegrationStatus } from '../types';
import { TRANSLATIONS, type Language } from '../lib/i18n';

interface SettingsViewProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  integrationStatus: IntegrationStatus;
  checkingStatus: boolean;
  onRefreshStatus: () => void;
  onExportWorkspace: () => void;
  onImportWorkspace: (rawJson: string) => { ok: boolean; message: string };
  onResetWorkspace: () => void;
}

const ENV_TEMPLATE_FR = `# Jira Cloud REST API v3
JIRA_BASE_URL=https://votre-equipe.atlassian.net
JIRA_EMAIL=prenom.nom@entreprise.com
JIRA_API_TOKEN=votre_token_atlassian

# Bitbucket Cloud API 2.0
BITBUCKET_WORKSPACE=votre-workspace
BITBUCKET_USERNAME=votre-identifiant-bitbucket
BITBUCKET_APP_PASSWORD=votre_app_password
# Optionnel : liste de dépôts séparés par des virgules
BITBUCKET_REPOS=api-core,web-app`;

const ENV_TEMPLATE_EN = `# Jira Cloud REST API v3
JIRA_BASE_URL=https://your-team.atlassian.net
JIRA_EMAIL=name@company.com
JIRA_API_TOKEN=your_atlassian_api_token

# Bitbucket Cloud API 2.0
BITBUCKET_WORKSPACE=your-workspace
BITBUCKET_USERNAME=your-bitbucket-username
BITBUCKET_APP_PASSWORD=your_app_password
# Optional: comma-separated list of repository slugs
BITBUCKET_REPOS=api-core,web-app`;

export function SettingsView({
  lang,
  onChangeLang,
  integrationStatus,
  checkingStatus,
  onRefreshStatus,
  onExportWorkspace,
  onImportWorkspace,
  onResetWorkspace,
}: SettingsViewProps) {
  const s = TRANSLATIONS[lang].settings;
  const envTemplate = lang === 'en' ? ENV_TEMPLATE_EN : ENV_TEMPLATE_FR;

  const [copiedEnv, setCopiedEnv] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(envTemplate);
      setCopiedEnv(true);
      window.setTimeout(() => setCopiedEnv(false), 1800);
    } catch {
      // ignore
    }
  };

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

      {/* Server-side API connection status */}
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
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {s.jiraTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {integrationStatus.jira.configured
                  ? s.jiraConfigured(integrationStatus.jira.host)
                  : s.jiraMissing}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                integrationStatus.jira.configured
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {integrationStatus.jira.configured ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  {s.configured}
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4" />
                  {s.notConfigured}
                </>
              )}
            </span>
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {s.bitbucketTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {integrationStatus.bitbucket.configured
                  ? s.bitbucketConfigured(
                      integrationStatus.bitbucket.workspace,
                      integrationStatus.bitbucket.reposCount
                    )
                  : s.bitbucketMissing}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                integrationStatus.bitbucket.configured
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {integrationStatus.bitbucket.configured ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  {s.configured}
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4" />
                  {s.notConfigured}
                </>
              )}
            </span>
          </div>
        </div>

        <div className="p-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {s.envTemplateIntro} <span className="font-mono">.env</span> {s.envTemplateSuffix}
            </p>
            <button
              type="button"
              onClick={handleCopyEnv}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {copiedEnv ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  {s.copied}
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  {s.copyEnv}
                </>
              )}
            </button>
          </div>
          <pre className="p-4 rounded-md bg-slate-900 dark:bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
            {envTemplate}
          </pre>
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
