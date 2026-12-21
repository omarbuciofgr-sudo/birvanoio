import * as React from "react";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";
import { AppInstallProvider } from "@/components/AppInstall";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SubscriptionProvider } from "@/contexts/SubscriptionContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminRoute from "@/components/AdminRoute";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Leads from "./pages/Leads";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import Campaigns from "./pages/Campaigns";
import Templates from "./pages/Templates";
import VoiceAgent from "./pages/VoiceAgent";
import AdminImport from "./pages/AdminImport";
import Contacts from "./pages/Contacts";
import CheckoutSuccess from "./pages/CheckoutSuccess";
import CheckoutCancel from "./pages/CheckoutCancel";
import WebScraper from "./pages/WebScraper";
import SchemaTemplates from "./pages/admin/SchemaTemplates";
import ClientOrganizations from "./pages/admin/ClientOrganizations";
import ScrapeJobs from "./pages/admin/ScrapeJobs";
import ScrapedLeads from "./pages/admin/ScrapedLeads";
import APISettings from "./pages/admin/APISettings";
import ScraperSettings from "./pages/admin/ScraperSettings";
import CostCalculator from "./pages/admin/CostCalculator";
import ProviderUsage from "./pages/admin/ProviderUsage";
import ClientLeads from "./pages/client/ClientLeads";
import CSVEnrichment from "./pages/CSVEnrichment";
import ProspectSearch from "./pages/ProspectSearch";
import Reports from "./pages/Reports";
import AIAgents from "./pages/AIAgents";
import Signals from "./pages/Signals";
import Billing from "./pages/Billing";
import Tools from "./pages/Tools";
import LeadPipeline from "./pages/LeadPipeline";
import Sequences from "./pages/Sequences";
import Team from "./pages/Team";
import AdvancedAnalytics from "./pages/AdvancedAnalytics";
import NotFound from "./pages/NotFound";
import Trust from "./pages/Trust";
import Accounts from "./pages/Accounts";
import RealtorDeals from "./pages/RealtorDeals";
import Marketing from "./pages/Marketing";
import GoogleCalendarReturn from "./pages/oauth/GoogleCalendarReturn";
import GmailReturn from "./pages/oauth/GmailReturn";
import AccountDetail from "./pages/AccountDetail";
import LeadDetail from "./pages/LeadDetail";
import OwnerDetail from "./pages/OwnerDetail";
import OAuthConsent from "./pages/OAuthConsent";
import RealEstateAudience from "./pages/RealEstateAudience";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import MyResults from "./pages/MyResults";
import Automations from "./pages/Automations";
import Playbook from "./pages/Playbook";
import CallTracking from "./pages/CallTracking";
import FollowUps from "./pages/FollowUps";
import PublicInfo from "./pages/PublicInfo";
import OwnerAudiencePage from "./pages/OwnerAudiencePage";
import CompareIndex from "./pages/CompareIndex";
import CompetitorComparison from "./pages/CompetitorComparison";
import { NoIndex } from "./components/Seo";


const queryClient = new QueryClient();

const App = React.forwardRef<HTMLDivElement>((_props, ref) => (
  <div ref={ref} style={{ display: "contents" }}>
  <ThemeProvider attribute="class" defaultTheme="light">
    <AppInstallProvider>
    <QueryClientProvider client={queryClient}>
      <SubscriptionProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AppErrorBoundary>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/home" element={<Navigate to="/" replace />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/pricing" element={<PublicInfo kind="pricing" />} />
              <Route path="/about" element={<PublicInfo kind="about" />} />
              <Route path="/features" element={<PublicInfo kind="features" />} />
              <Route path="/customers" element={<PublicInfo kind="customers" />} />
              <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />

              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/dashboard/leads" element={<ProtectedRoute><Leads /></ProtectedRoute>} />
              <Route path="/dashboard/leads/:id" element={<ProtectedRoute><LeadDetail /></ProtectedRoute>} />
              <Route path="/dashboard/owners/:ref" element={<ProtectedRoute><OwnerDetail /></ProtectedRoute>} />
              <Route path="/oauth/google-calendar/return" element={<><NoIndex /><GoogleCalendarReturn /></>} />
              <Route path="/oauth/gmail/return" element={<><NoIndex /><GmailReturn /></>} />
              <Route path="/dashboard/deals" element={<ProtectedRoute><RealtorDeals /></ProtectedRoute>} />
              <Route path="/dashboard/marketing" element={<ProtectedRoute><Marketing /></ProtectedRoute>} />
              <Route path="/dashboard/accounts" element={<ProtectedRoute><Accounts /></ProtectedRoute>} />
              <Route path="/dashboard/accounts/:name" element={<ProtectedRoute><AccountDetail /></ProtectedRoute>} />
              <Route path="/dashboard/analytics" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
              <Route path="/dashboard/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
              <Route path="/dashboard/outreach" element={<Navigate to="/dashboard/campaigns" replace />} />
              <Route path="/dashboard/campaigns" element={<ProtectedRoute><Campaigns /></ProtectedRoute>} />
              <Route path="/dashboard/playbook" element={<ProtectedRoute><Playbook /></ProtectedRoute>} />
               <Route path="/dashboard/call-tracking" element={<ProtectedRoute><CallTracking /></ProtectedRoute>} />
               <Route path="/dashboard/follow-ups" element={<ProtectedRoute><FollowUps /></ProtectedRoute>} />
              <Route path="/dashboard/templates" element={<ProtectedRoute><Templates /></ProtectedRoute>} />
              <Route path="/dashboard/voice-agent" element={<ProtectedRoute><VoiceAgent /></ProtectedRoute>} />
              <Route path="/admin/import" element={<AdminRoute><AdminImport /></AdminRoute>} />
              <Route path="/dashboard/contacts" element={<ProtectedRoute><Contacts /></ProtectedRoute>} />
              <Route path="/dashboard/scraper" element={<ProtectedRoute><WebScraper /></ProtectedRoute>} />
              <Route path="/dashboard/rentcast" element={<Navigate to="/dashboard/scraper?tab=real-estate" replace />} />
              <Route path="/admin/schema-templates" element={<AdminRoute><SchemaTemplates /></AdminRoute>} />
              <Route path="/admin/clients" element={<AdminRoute><ClientOrganizations /></AdminRoute>} />
              <Route path="/admin/scrape-jobs" element={<AdminRoute><ScrapeJobs /></AdminRoute>} />
              <Route path="/admin/scraped-leads" element={<AdminRoute><ScrapedLeads /></AdminRoute>} />
              <Route path="/admin/api-settings" element={<AdminRoute><APISettings /></AdminRoute>} />
               <Route path="/admin/scraper-settings" element={<AdminRoute><ScraperSettings /></AdminRoute>} />
               <Route path="/admin/cost-calculator" element={<AdminRoute><CostCalculator /></AdminRoute>} />
               <Route path="/admin/provider-usage" element={<AdminRoute><ProviderUsage /></AdminRoute>} />
               <Route path="/client/leads" element={<ProtectedRoute><ClientLeads /></ProtectedRoute>} />
              <Route path="/dashboard/csv-enrichment" element={<ProtectedRoute><CSVEnrichment /></ProtectedRoute>} />
              <Route path="/dashboard/prospect-search" element={<ProtectedRoute><ProspectSearch /></ProtectedRoute>} />
              <Route path="/dashboard/automations" element={<ProtectedRoute><Automations /></ProtectedRoute>} />
              <Route path="/dashboard/results" element={<ProtectedRoute><MyResults /></ProtectedRoute>} />
              <Route path="/dashboard/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
              <Route path="/checkout/success" element={<ProtectedRoute><NoIndex /><CheckoutSuccess /></ProtectedRoute>} />
              <Route path="/checkout/cancel" element={<ProtectedRoute><NoIndex /><CheckoutCancel /></ProtectedRoute>} />
              <Route path="/dashboard/ai-agents" element={<ProtectedRoute><AIAgents /></ProtectedRoute>} />
              <Route path="/dashboard/signals" element={<ProtectedRoute><Signals /></ProtectedRoute>} />
              <Route path="/dashboard/billing" element={<ProtectedRoute><Billing /></ProtectedRoute>} />
              <Route path="/dashboard/tools" element={<ProtectedRoute><Tools /></ProtectedRoute>} />
              <Route path="/dashboard/pipeline" element={<ProtectedRoute><LeadPipeline /></ProtectedRoute>} />
              <Route path="/dashboard/sequences" element={<ProtectedRoute><Sequences /></ProtectedRoute>} />
              <Route path="/dashboard/team" element={<ProtectedRoute><Team /></ProtectedRoute>} />
              <Route path="/dashboard/advanced-analytics" element={<ProtectedRoute><AdvancedAnalytics /></ProtectedRoute>} />
              <Route path="/trust" element={<Trust />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/who-we-help/:audience" element={<RealEstateAudience />} />
              <Route path="/frbo-leads" element={<OwnerAudiencePage audience="frbo-leads" />} />
              <Route path="/compare" element={<CompareIndex />} />
              <Route path="/compare/redx" element={<CompetitorComparison competitor="redx" />} />
              <Route path="/compare/vulcan7" element={<CompetitorComparison competitor="vulcan7" />} />
              <Route path="/compare/landvoice" element={<CompetitorComparison competitor="landvoice" />} />
              <Route path="/compare/propstream" element={<CompetitorComparison competitor="propstream" />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            </Routes>
            </AppErrorBoundary>
          </BrowserRouter>
        </TooltipProvider>
      </SubscriptionProvider>
    </QueryClientProvider>
    </AppInstallProvider>
  </ThemeProvider>
  </div>
));

App.displayName = "App";

export default App;
