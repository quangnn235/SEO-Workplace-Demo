/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ToastContainer } from './components/ui/ToastContainer';
import { DashboardPage } from './pages/DashboardPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { KeywordResearchPage } from './pages/KeywordResearchPage';
import { KeywordMappingPage } from './pages/KeywordMappingPage';
import { ContentStudioPage } from './pages/ContentStudioPage';
import { TechnicalAuditPage } from './pages/TechnicalAuditPage';
import { OnPageCheckerPage } from './pages/OnPageCheckerPage';
import { CompetitorAnalysisPage } from './pages/CompetitorAnalysisPage';
import { SeoPerformancePage } from './pages/SeoPerformancePage';
import { SeoPlannerPage } from './pages/SeoPlannerPage';
import { SettingsPage } from './pages/SettingsPage';

const WorkspaceShell: React.FC = () => {
  const { activePage } = useWorkspace();
  const { t, locale } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const pageTitle = t(`layout.pageMeta.${activePage}.title`);
    const brand = t('layout.brandName');
    document.title = `${pageTitle} · ${brand}`;
  }, [activePage, locale, t]);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'projects':
        return <ProjectsPage />;
      case 'keyword-research':
        return <KeywordResearchPage />;
      case 'keyword-mapping':
        return <KeywordMappingPage />;
      case 'content-studio':
        return <ContentStudioPage />;
      case 'technical-audit':
        return <TechnicalAuditPage />;
      case 'onpage-checker':
        return <OnPageCheckerPage />;
      case 'competitor-analysis':
        return <CompetitorAnalysisPage />;
      case 'seo-performance':
        return <SeoPerformancePage />;
      case 'seo-planner':
        return <SeoPlannerPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-[1400px]">{renderPage()}</div>
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <I18nProvider>
      <WorkspaceProvider>
        <WorkspaceShell />
      </WorkspaceProvider>
    </I18nProvider>
  );
}
