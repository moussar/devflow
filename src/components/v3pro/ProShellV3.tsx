import type { ReactNode } from 'react';
import {
  BookOpen,
  Compass,
  FolderGit2,
  GitBranch,
  GitPullRequest,
  Layers,
  Menu,
  Moon,
  Search,
  Settings2,
  Sun,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import type { DesignVersion, ProjectProfile, ProPillar } from '../../types';
import { TRANSLATIONS, type Language } from '../../lib/i18n';

interface ProShellV3Props {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  zoom: number;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onZoomReset: () => void;
  designVersion: DesignVersion;
  onChangeDesignVersion: (v: DesignVersion) => void;
  activePillar: ProPillar;
  onSelectPillar: (pillar: ProPillar) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  projects: ProjectProfile[];
  activeProject: ProjectProfile;
  onChangeProject: (projectId: string) => void;
  currentBranch: string;
  onJumpToGit: () => void;
  onOpenPalette: () => void;
  onToggleCompanion: () => void;
  companionOpen: boolean;
  primaryAction: ReactNode;
  counts: {
    delivery: number;
    workbench: number;
    library: number;
    focusAlerts: number;
  };
  children: ReactNode;
}

export function ProShellV3({
  lang,
  onChangeLang,
  theme,
  onToggleTheme,
  zoom,
  onZoomOut,
  onZoomIn,
  onZoomReset,
  designVersion,
  onChangeDesignVersion,
  activePillar,
  onSelectPillar,
  mobileMenuOpen,
  setMobileMenuOpen,
  projects,
  activeProject,
  onChangeProject,
  currentBranch,
  onJumpToGit,
  onOpenPalette,
  onToggleCompanion,
  companionOpen,
  primaryAction,
  counts,
  children,
}: ProShellV3Props) {
  const t = TRANSLATIONS[lang];
  const pro = t.pro;

  const pillars: Array<{
    id: ProPillar;
    label: string;
    icon: typeof Compass;
    count?: number;
  }> = [
    { id: 'focus', label: pro.pillarFocus, icon: Compass, count: counts.focusAlerts },
    { id: 'delivery', label: pro.pillarDelivery, icon: GitPullRequest, count: counts.delivery },
    { id: 'workbench', label: pro.pillarWorkbench, icon: Wrench, count: counts.workbench },
    { id: 'library', label: pro.pillarLibrary, icon: BookOpen, count: counts.library },
    { id: 'agents', label: pro.pillarAgents, icon: Terminal },
  ];

  const currentPillarLabel =
    activePillar === 'settings'
      ? pro.pillarSettings
      : pillars.find((p) => p.id === activePillar)?.label || pro.pillarFocus;

  const mobileNavContent = (
    <div className="flex flex-col h-full">
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-50">
          DevFlow
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label={t.nav.closeNav}
          className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {[...pillars, { id: 'settings' as ProPillar, label: pro.pillarSettings, icon: Settings2 }].map(
          (item) => {
            const Icon = item.icon;
            const active = activePillar === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectPillar(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-md transition-colors ${
                  active
                    ? 'bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {'count' in item && typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {item.count}
                  </span>
                )}
              </button>
            );
          }
        )}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            {pro.railDesignLabel}
          </span>
          <div className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
            {(['v1', 'v2', 'v3'] as const).map((ver) => (
              <button
                key={ver}
                type="button"
                onClick={() => onChangeDesignVersion(ver)}
                aria-pressed={designVersion === ver}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors ${
                  designVersion === ver
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {ver.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onChangeLang(lang === 'fr' ? 'en' : 'fr')}
            className="flex-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-md"
          >
            {lang.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-md"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {theme === 'dark' ? t.nav.lightMode : t.nav.darkMode}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Slim Architectural Rail (84px) */}
      <aside className="hidden lg:flex flex-col w-[84px] shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen select-none">
        {/* Brand mark */}
        <div className="h-14 flex items-center justify-center border-b border-slate-200 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => onSelectPillar('focus')}
            title="DevFlow"
            className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            DF
          </button>
        </div>

        {/* 5 Core Flow Pillars */}
        <nav
          aria-label={t.nav.mainNavLabel}
          className="flex-1 py-3 px-2 flex flex-col items-center gap-1.5 overflow-y-auto"
        >
          {pillars.map((item) => {
            const Icon = item.icon;
            const active = activePillar === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPillar(item.id)}
                title={item.label}
                aria-current={active ? 'page' : undefined}
                className={`relative w-full py-2.5 px-1 flex flex-col items-center justify-center gap-1 rounded-lg transition-colors ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="text-[10px] font-medium leading-none truncate max-w-full">
                  {item.label}
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="absolute top-1.5 right-2 font-mono text-[10px] tabular-nums font-semibold text-slate-500 dark:text-slate-400">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Utility Cluster: Settings, V1/V2/V3 Switcher, FR/EN, Theme, Zoom */}
        <div className="p-2 border-t border-slate-200 dark:border-slate-800 flex flex-col items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectPillar('settings')}
            title={pro.pillarSettings}
            aria-current={activePillar === 'settings' ? 'page' : undefined}
            className={`w-full py-2 flex flex-col items-center gap-0.5 rounded-lg transition-colors ${
              activePillar === 'settings'
                ? 'bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Settings2 className="w-4 h-4" />
            <span className="text-[10px] font-medium leading-none">{pro.pillarSettings}</span>
          </button>

          {/* Compact V1 / V2 / V3 Switcher */}
          <div
            role="group"
            aria-label={t.v2.designCardTitle}
            className="w-full grid grid-cols-3 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md"
          >
            {(['v1', 'v2', 'v3'] as const).map((ver) => (
              <button
                key={ver}
                type="button"
                onClick={() => onChangeDesignVersion(ver)}
                aria-pressed={designVersion === ver}
                title={
                  ver === 'v1'
                    ? t.v2.v1Label
                    : ver === 'v2'
                    ? t.v2.v2Label
                    : pro.v3Label
                }
                className={`py-1 text-[10px] font-semibold rounded transition-colors ${
                  designVersion === ver
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {ver.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Language & Theme compact row */}
          <div className="w-full flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => onChangeLang(lang === 'fr' ? 'en' : 'fr')}
              title={pro.railLangToggle}
              className="flex-1 py-1.5 text-[11px] font-mono font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
            >
              {lang.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              title={pro.railThemeToggle}
              aria-label={pro.railThemeToggle}
              className="flex-1 py-1.5 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Compact Zoom */}
          <div className="w-full flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400 px-0.5">
            <button
              type="button"
              onClick={onZoomOut}
              disabled={zoom <= 80}
              aria-label={t.nav.zoomOutAria}
              className="px-1 py-0.5 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-30"
            >
              -
            </button>
            <button
              type="button"
              onClick={onZoomReset}
              title={pro.railZoomReset}
              className="tabular-nums hover:text-slate-900 dark:hover:text-slate-100"
            >
              {zoom}%
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              disabled={zoom >= 130}
              aria-label={t.nav.zoomInAria}
              className="px-1 py-0.5 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-30"
            >
              +
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-full">
            {mobileNavContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Crisp 3-Zone Top Bar */}
        <header className="h-14 sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Zone 1: Project + Breadcrumb + Current Branch */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t.nav.openNav}
              className="lg:hidden p-1.5 -ml-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
              <FolderGit2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              <select
                value={activeProject.id}
                onChange={(e) => onChangeProject(e.target.value)}
                aria-label={t.v2.projectLabel}
                className="text-xs font-medium bg-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 focus:outline-none cursor-pointer pr-1"
              >
                {projects.map((proj) => (
                  <option
                    key={proj.id}
                    value={proj.id}
                    className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {proj.name}
                  </option>
                ))}
              </select>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
            </div>

            <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
              {currentPillarLabel}
            </h1>

            <span className="hidden xl:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={onJumpToGit}
              title={currentBranch}
              className="hidden xl:inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors min-w-0 max-w-[240px]"
            >
              <GitBranch className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{currentBranch}</span>
            </button>
          </div>

          {/* Zone 2: Centered Universal Command Trigger */}
          <button
            type="button"
            onClick={onOpenPalette}
            className="hidden md:flex items-center justify-between gap-3 w-full max-w-md px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-lg transition-colors"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <Search className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{pro.searchPlaceholder}</span>
            </span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 shrink-0">
              Ctrl+K
            </kbd>
          </button>

          {/* Zone 3: AI Companion Drawer + Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleCompanion}
              aria-pressed={companionOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                companionOpen
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Terminal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span className="hidden sm:inline">{pro.companionBtn}</span>
            </button>
            {primaryAction}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
