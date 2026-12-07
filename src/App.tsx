import { Component, lazy, Suspense, type ErrorInfo, type ReactNode } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { CurrencyProvider } from "./lib/currency";
import { SiteLayout } from "./components/site/SiteLayout";
import { HomePage } from "./pages/Home";
import { AboutPage } from "./pages/About";
import { ServicesPage } from "./pages/Services";
import { ServiceDetailPage } from "./pages/ServiceDetail";
import { IndustriesPage } from "./pages/Industries";
import { IndustryDetailPage } from "./pages/IndustryDetail";
import { WorkPage } from "./pages/Work";
import { CaseStudyPage } from "./pages/CaseStudy";
import { PricingPage } from "./pages/Pricing";
import { InsightsPage } from "./pages/Insights";
import { ArticlePage } from "./pages/Article";
import { ContactPage } from "./pages/Contact";
import { StartProjectPage } from "./pages/StartProject";
import { AssessmentThankYouPage } from "./pages/AssessmentThankYou";
import { PrivacyPage, TermsPage } from "./pages/Legal";
import { NotFoundPage } from "./pages/NotFound";
import { AdminLayout } from "./components/admin/AdminLayout";

const AdminLoginPage = lazy(() => import("./pages/admin/Login").then((module) => ({ default: module.AdminLoginPage })));
const ExecutiveOverviewPage = lazy(() => import("./pages/admin/ExecutiveOverview").then((module) => ({ default: module.ExecutiveOverviewPage })));
const LeadsPage = lazy(() => import("./pages/admin/Leads").then((module) => ({ default: module.LeadsPage })));
const LeadDetailPage = lazy(() => import("./pages/admin/LeadDetail").then((module) => ({ default: module.LeadDetailPage })));
const CrmPage = lazy(() => import("./pages/admin/Crm").then((module) => ({ default: module.CrmPage })));
const AiIntelligencePage = lazy(() => import("./pages/admin/AiIntelligence").then((module) => ({ default: module.AiIntelligencePage })));
const ConciergeAdminPage = lazy(() => import("./pages/admin/Concierge").then((module) => ({ default: module.ConciergeAdminPage })));
const ProposalsPage = lazy(() => import("./pages/admin/Proposals").then((module) => ({ default: module.ProposalsPage })));
const ClientsPage = lazy(() => import("./pages/admin/Clients").then((module) => ({ default: module.ClientsPage })));
const ProjectsPage = lazy(() => import("./pages/admin/Projects").then((module) => ({ default: module.ProjectsPage })));
const TasksPage = lazy(() => import("./pages/admin/Tasks").then((module) => ({ default: module.TasksPage })));
const SupportPage = lazy(() => import("./pages/admin/Support").then((module) => ({ default: module.SupportPage })));
const AnalyticsPage = lazy(() => import("./pages/admin/Analytics").then((module) => ({ default: module.AnalyticsPage })));
const MarketingPage = lazy(() => import("./pages/admin/Marketing").then((module) => ({ default: module.MarketingPage })));
const ReportsPage = lazy(() => import("./pages/admin/Reports").then((module) => ({ default: module.ReportsPage })));
const FinancePage = lazy(() => import("./pages/admin/Finance").then((module) => ({ default: module.FinancePage })));
const TeamPage = lazy(() => import("./pages/admin/Team").then((module) => ({ default: module.TeamPage })));
const SettingsPage = lazy(() => import("./pages/admin/Settings").then((module) => ({ default: module.SettingsPage })));

class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("TK application error", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="grid min-h-screen place-items-center bg-ink-950 px-6 text-center">
          <div className="max-w-lg">
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-electric-300">Unexpected error</div>
            <h1 className="mt-4 text-2xl font-semibold text-white">This view could not be rendered.</h1>
            <p className="mt-3 text-sm leading-7 text-mist-400">The rest of the platform may still be available. Reload the page or return to the home page. No data has been submitted by this error.</p>
            <div className="mt-6 flex justify-center gap-3">
              <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
              <Link to="/" className="btn btn-secondary">Back to home</Link>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function RouteLoader() {
  return (
    <div className="grid min-h-[60vh] place-items-center bg-ink-950">
      <div className="flex items-center gap-3 text-[11px] text-mist-500">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/10 border-t-electric-400" />
        Loading workspace...
      </div>
    </div>
  );
}

export function App() {
  return (
    <AppErrorBoundary>
      <CurrencyProvider>
        <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/:slug" element={<ServiceDetailPage />} />
            <Route path="/industries" element={<IndustriesPage />} />
            <Route path="/industries/:slug" element={<IndustryDetailPage />} />
            <Route path="/work" element={<WorkPage />} />
            <Route path="/work/:slug" element={<CaseStudyPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/insights/:slug" element={<ArticlePage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/start-project" element={<StartProjectPage />} />
            <Route path="/start-project/thank-you" element={<AssessmentThankYouPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<ExecutiveOverviewPage />} />
            <Route path="leads" element={<LeadsPage />} />
            <Route path="leads/:id" element={<LeadDetailPage />} />
            <Route path="crm" element={<CrmPage />} />
            <Route path="ai-intelligence" element={<AiIntelligencePage />} />
            <Route path="concierge" element={<ConciergeAdminPage />} />
            <Route path="proposals" element={<ProposalsPage />} />
            <Route path="clients" element={<ClientsPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="support" element={<SupportPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="marketing" element={<MarketingPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="finance" element={<FinancePage />} />
            <Route path="team" element={<TeamPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Routes>
        </Suspense>
      </CurrencyProvider>
    </AppErrorBoundary>
  );
}
