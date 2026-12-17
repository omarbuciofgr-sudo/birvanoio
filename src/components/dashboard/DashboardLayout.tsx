import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  LayoutDashboard,
  BookOpen,
  PhoneCall,
  CalendarClock,
  Users,
  Kanban,
  Settings,
  LogOut,
  Menu,
  X,
  Mail,
  Bot,
  FileText,
  Inbox,
  Globe,
  Key,
  Briefcase,
  ClipboardList,
  Upload,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  Bell,
  Command,
  Zap,
  Sparkles,
  Calculator,
  CreditCard,
  Wrench,
  Workflow,
  UsersRound,
  BarChart3,
  Send,
  Wand2,
  Building2,
  Handshake,
  Megaphone,
  House,
} from "lucide-react";
import brivanoLogo from "@/assets/logo-min-4.png";
import brivanoIcon from "@/assets/brivano-b-icon.png";
import { BrivanoLogo } from "@/components/BrivanoLogo";
import { AssistantProvider, useAssistant } from "@/components/assistant/AssistantContext";
import { AssistantPanel } from "@/components/assistant/AssistantPanel";
import { MessageSquarePlus } from "lucide-react";
import { NotificationBell } from "@/components/dashboard/NotificationBell";
import { usePersona } from "@/hooks/usePersona";
import PersonaSetupDialog from "@/components/onboarding/PersonaSetupDialog";
import { MobileRealEstateNav } from "@/components/dashboard/MobileRealEstateNav";
import { RemainingCredits } from "@/components/dashboard/RemainingCredits";

interface DashboardLayoutProps {
  children: React.ReactNode;
  fullWidth?: boolean;
}

type NavItem = { name: string; href: string; icon: any };
type NavSection = {
  label: string;
  collapsible?: boolean;
  groupIcon?: any;
  items: NavItem[];
};

const navSections: NavSection[] = [
  {
    label: "Core",
    items: [
      { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
      { name: "Find Owners", href: "/dashboard/scraper?tab=real-estate", icon: House },
      { name: "Leads", href: "/dashboard/leads", icon: Users },
      { name: "Accounts", href: "/dashboard/accounts", icon: Building2 },
      { name: "Deals", href: "/dashboard/deals", icon: Handshake },
      { name: "Lead Pipeline", href: "/dashboard/pipeline", icon: Kanban },
      { name: "Playbook", href: "/dashboard/playbook", icon: BookOpen },
      { name: "Call Tracking", href: "/dashboard/call-tracking", icon: PhoneCall },
      { name: "Follow-Ups", href: "/dashboard/follow-ups", icon: CalendarClock },
    ],
  },
  {
    label: "Content",
    collapsible: true,
    groupIcon: Send,
    items: [
      { name: "Sequences", href: "/dashboard/sequences", icon: Workflow },
      { name: "Campaigns", href: "/dashboard/campaigns", icon: Mail },
      { name: "Templates", href: "/dashboard/templates", icon: FileText },
      { name: "Marketing", href: "/dashboard/marketing", icon: Megaphone },
    ],
  },
  {
    label: "Tools",
    collapsible: true,
    groupIcon: Wand2,
    items: [
      { name: "Brivano Scout", href: "/dashboard/scraper", icon: Globe },
      { name: "Enrichment Tools", href: "/dashboard/tools", icon: Wrench },
      { name: "AI Agents", href: "/dashboard/ai-agents", icon: Sparkles },
      { name: "Signals", href: "/dashboard/signals", icon: Zap },
      { name: "Voice Agent", href: "/dashboard/voice-agent", icon: Bot },
    ],
  },
  {
    label: "Workspace",
    collapsible: true,
    groupIcon: BarChart3,
    items: [
      { name: "Team", href: "/dashboard/team", icon: UsersRound },
      { name: "Analytics", href: "/dashboard/advanced-analytics", icon: BarChart3 },
      { name: "Reports", href: "/dashboard/reports", icon: ClipboardList },
      { name: "Billing", href: "/dashboard/billing", icon: CreditCard },
      { name: "Settings", href: "/dashboard/settings", icon: Settings },
    ],
  },
];

const realEstateNavItems: NavItem[] = [
  { name: "Home", href: "/dashboard", icon: LayoutDashboard },
  { name: "Find Owners", href: "/dashboard/scraper?tab=real-estate", icon: House },
  { name: "My Leads", href: "/dashboard/leads", icon: Users },
  { name: "Lead Pipeline", href: "/dashboard/pipeline", icon: Kanban },
  { name: "Outreach", href: "/dashboard/outreach", icon: Send },
  { name: "Playbook", href: "/dashboard/playbook", icon: BookOpen },
  { name: "Call Tracking", href: "/dashboard/call-tracking", icon: PhoneCall },
  { name: "Follow-Ups", href: "/dashboard/follow-ups", icon: CalendarClock },
  { name: "Settings & Billing", href: "/dashboard/settings", icon: Settings },
];

function AssistantTopButton() {
  const { openAssistant } = useAssistant();
  return (
    <Button variant="outline" size="sm" className="h-11 gap-1.5 px-3 text-xs md:h-8" onClick={() => openAssistant()} aria-label="Ask Brivano Assistant">
      <MessageSquarePlus className="h-4 w-4" /><span className="hidden sm:inline">Assistant</span>
    </Button>
  );
}

const DashboardLayout = (props: DashboardLayoutProps) => (
  <AssistantProvider><DashboardLayoutInner {...props} /></AssistantProvider>
);

const DashboardLayoutInner = ({ children, fullWidth = false }: DashboardLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { persona, needsSetup, savePersona, allowedNav, isRealtor } = usePersona();

  // Collapsible group state — persisted in localStorage, auto-open the group
  // containing the active route
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = window.localStorage.getItem("brivano:sidebarGroups");
      if (saved) return JSON.parse(saved);
    } catch {
      /* ignore */
    }
    return {};
  });

  // Auto-expand the group that contains the active route
  useEffect(() => {
    document.title = "Brivano Dashboard";
  }, []);

  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const section of navSections) {
        if (!section.collapsible) continue;
        const containsActive = section.items.some((i) => location.pathname === i.href);
        if (containsActive && !next[section.label]) {
          next[section.label] = true;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [location.pathname]);

  useEffect(() => {
    try {
      window.localStorage.setItem("brivano:sidebarGroups", JSON.stringify(openGroups));
    } catch {
      /* ignore */
    }
  }, [openGroups]);

  const toggleGroup = (label: string) =>
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));

  useEffect(() => {
    const checkUserRoles = async () => {
      if (!user?.id) return;

      try {
        const { data } = await supabase.rpc('has_role', {
          _user_id: user.id,
          _role: 'admin'
        });
        if (data) setIsAdmin(true);
      } catch {
        // ignore; default non-admin
      }

      const { data: clientData } = await supabase
        .from('client_users')
        .select('organization_id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (clientData?.organization_id) setIsClient(true);
    };
    checkUserRoles();
  }, [user?.id, user?.email]);


  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const adminNavItems = [
    { name: "Contacts", href: "/dashboard/contacts", icon: Inbox },
    { name: "Import Leads", href: "/admin/import", icon: Upload },
  ];

  const adminScraperItems = [
    { name: "Scrape Jobs", href: "/admin/scrape-jobs", icon: Globe },
    { name: "Scraped Leads", href: "/admin/scraped-leads", icon: Users },
    { name: "Schema Templates", href: "/admin/schema-templates", icon: FileText },
    { name: "Client Orgs", href: "/admin/clients", icon: Inbox },
    { name: "API Settings", href: "/admin/api-settings", icon: Key },
    { name: "Cost Calculator", href: "/admin/cost-calculator", icon: Calculator },
    { name: "Provider Usage", href: "/admin/provider-usage", icon: Calculator },
  ];

  const clientNavItems = [
    { name: "My Leads", href: "/client/leads", icon: Briefcase },
  ];

  const sidebarWidth = sidebarCollapsed ? "w-[68px]" : "w-64";

  return (
    <div className={`min-h-screen bg-background mobile-app-shell ${isRealtor && !isAdmin ? "real-estate-mobile-shell" : ""}`}>
      <PersonaSetupDialog
        open={needsSetup}
        initialRole={persona.role}
        initialGoals={persona.goals}
        onSave={async (role, goals, homeMarket) => {
          const res = await savePersona(role, goals, homeMarket);
          if (!res.error && role === "realtor" && homeMarket) {
            navigate("/dashboard/scraper?tab=real-estate&welcome=1");
          }
          return res;
        }}
      />
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && !(isRealtor && !isAdmin) && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar - h-screen so height is viewport-bound and nav scroll works */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen ${sidebarWidth} bg-card border-r border-border/60 transform transition-all duration-200 ease-out lg:translate-x-0 ${isRealtor && !isAdmin ? "hidden md:block" : ""} ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full min-h-0">
          {/* Logo */}
          <div className="shrink-0 flex items-center justify-between h-14 px-4 border-b border-border/60">
            <Link to="/" className="flex items-center">
              {sidebarCollapsed ? (
                <img src={brivanoIcon} alt="Brivano" className="w-8 h-8 object-contain dark:invert" />
              ) : (
                <BrivanoLogo className="h-20" />
              )}
            </Link>
            <div className="flex items-center gap-1">
              <button
                className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md hover:bg-muted text-muted-foreground transition-colors"
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              >
                <ChevronLeft className={`w-3.5 h-3.5 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`} />
              </button>
              <button
                className="lg:hidden h-7 w-7 flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Navigation - min-h-0 lets flex child shrink so overflow-y-auto works */}
          <nav className="flex-1 min-h-0 px-3 py-4 space-y-4 overflow-y-auto overflow-x-hidden">
            {isRealtor && !isAdmin ? (
              <div>
                {!sidebarCollapsed && (
                  <p className="px-3 mb-2 text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-[0.12em]">
                    Real Estate
                  </p>
                )}
                <div className="space-y-0.5">
                  {realEstateNavItems.map((item) => {
                    const itemPath = item.href.split("?")[0];
                    const outreachPaths = ["/dashboard/outreach", "/dashboard/campaigns", "/dashboard/sequences", "/dashboard/templates"];
                    const isActive = item.name === "Outreach"
                      ? outreachPaths.includes(location.pathname)
                      : location.pathname === itemPath;
                    return (
                      <Link
                        key={item.name}
                        to={item.href}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-150 group relative ${
                          isActive ? "bg-primary/[0.08] text-primary font-medium" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
                        onClick={() => setSidebarOpen(false)}
                        title={sidebarCollapsed ? item.name : undefined}
                      >
                        {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-primary" />}
                        <item.icon className="w-[18px] h-[18px] shrink-0" />
                        {!sidebarCollapsed && <span className="text-[13px]">{item.name}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : navSections.map((section) => {
              const filteredItems = section.items.filter(
                (item: any) =>
                  (!item.adminOnly || isAdmin) &&
                  (item.name !== "Find Owners" || isRealtor || isAdmin) &&
                  !(isRealtor && item.name === "Brivano Scout") &&
                  // Realtors use Deals instead of Accounts
                  !(isRealtor && item.href === "/dashboard/accounts") &&
                  !(!isRealtor && !isAdmin && item.href === "/dashboard/deals") &&
                  (isAdmin || !allowedNav || allowedNav.has(item.href.split("?")[0]))
              );
              if (filteredItems.length === 0) return null;

              const isCollapsibleGroup = !!section.collapsible && !sidebarCollapsed;
              const isOpen = !isCollapsibleGroup || openGroups[section.label] !== false;
              // Default-open if user has never toggled
              const effectiveOpen = isCollapsibleGroup
                ? (openGroups[section.label] ?? false) ||
                  filteredItems.some((i) => location.pathname === i.href)
                : true;
              const GroupIcon = section.groupIcon;

              return (
                <div key={section.label}>
                  {!sidebarCollapsed && (
                    isCollapsibleGroup ? (
                      <button
                        type="button"
                        onClick={() => toggleGroup(section.label)}
                        className="w-full flex items-center justify-between px-3 py-1.5 mb-1 rounded-md text-[10px] font-semibold text-muted-foreground/80 uppercase tracking-[0.12em] hover:bg-muted/40 hover:text-foreground transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          {GroupIcon && <GroupIcon className="w-3.5 h-3.5" />}
                          {section.label}
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-150 ${
                            effectiveOpen ? "" : "-rotate-90"
                          }`}
                        />
                      </button>
                    ) : (
                      <p className="px-3 mb-2 text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-[0.12em]">
                        {section.label}
                      </p>
                    )
                  )}
                  {(!isCollapsibleGroup || effectiveOpen) && (
                    <div className={`space-y-0.5 ${isCollapsibleGroup ? "pl-2" : ""}`}>
                      {filteredItems.map((item) => {
                        const itemPath = item.href.split("?")[0];
                        const isActive = location.pathname === itemPath;
                        return (
                          <Link
                            key={item.name}
                            to={item.href}
                            className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-150 group relative ${
                              isActive
                                ? "bg-primary/[0.08] text-primary font-medium"
                                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                            } ${sidebarCollapsed ? "justify-center px-0" : ""}`}
                            onClick={() => setSidebarOpen(false)}
                            title={sidebarCollapsed ? item.name : undefined}
                          >
                            {isActive && (
                              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-primary" />
                            )}
                            <item.icon
                              className={`w-[18px] h-[18px] shrink-0 ${
                                isActive ? "" : "group-hover:text-foreground"
                              }`}
                            />
                            {!sidebarCollapsed && (
                              <span className="text-[13px]">{item.name}</span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Admin items */}
            {isAdmin && (
              <div>
                {!sidebarCollapsed && (
                  <p className="px-3 mb-2 text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-[0.12em]">
                    Admin
                  </p>
                )}
                <div className="space-y-0.5">
                  {[...adminNavItems, ...adminScraperItems].map((item) => {
                    const isActive = location.pathname === item.href;
                    return (
                      <Link
                        key={item.name}
                        to={item.href}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-150 group relative ${
                          isActive
                            ? "bg-primary/[0.08] text-primary font-medium"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
                        onClick={() => setSidebarOpen(false)}
                        title={sidebarCollapsed ? item.name : undefined}
                      >
                        {isActive && (
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-primary" />
                        )}
                        <item.icon className={`w-[18px] h-[18px] shrink-0`} />
                        {!sidebarCollapsed && <span className="text-[13px]">{item.name}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Client items */}
            {isClient && !isAdmin && !isRealtor && (
              <div>
                {!sidebarCollapsed && (
                  <p className="px-3 mb-2 text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-[0.12em]">
                    Client
                  </p>
                )}
                <div className="space-y-0.5">
                  {clientNavItems.map((item) => {
                    const isActive = location.pathname === item.href;
                    return (
                      <Link
                        key={item.name}
                        to={item.href}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-150 group relative ${
                          isActive
                            ? "bg-primary/[0.08] text-primary font-medium"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
                        onClick={() => setSidebarOpen(false)}
                        title={sidebarCollapsed ? item.name : undefined}
                      >
                        {isActive && (
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-primary" />
                        )}
                        <item.icon className={`w-[18px] h-[18px] shrink-0`} />
                        {!sidebarCollapsed && <span className="text-[13px]">{item.name}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </nav>

          {/* User section - shrink-0 so nav gets remaining space for scroll */}
          <div className="shrink-0 p-3 border-t border-border/60">
            {!sidebarCollapsed ? (
              <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-muted/40">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center ring-1 ring-primary/10">
                  <span className="text-xs font-semibold text-primary">
                    {user?.email?.[0].toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">
                    {user?.email?.split('@')[0]}
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {user?.email}
                  </p>
                </div>
                <button
                  onClick={handleSignOut}
                  className="h-7 w-7 rounded-md flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleSignOut}
                className="w-full h-9 rounded-md flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className={`transition-all duration-200 ${sidebarCollapsed ? 'lg:pl-[68px]' : 'lg:pl-64'}`}>
        {/* Top bar */}
        <header className="sticky top-0 z-30 min-h-14 bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl border-b border-border/60 md:pt-0">
          <div className="flex flex-wrap items-center justify-between min-h-14 gap-2 px-3 py-1 sm:px-4 lg:px-6">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                className={`${isRealtor && !isAdmin ? "hidden md:flex lg:hidden" : "lg:hidden"} min-h-11 min-w-11 items-center justify-center -ml-2 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition-colors`}
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </button>
              <Link to="/dashboard" aria-label="Brivano home" className="flex h-11 w-11 items-center justify-center md:hidden">
                <img src={brivanoIcon} alt="" className="h-8 w-8 object-contain dark:invert" />
              </Link>
              {/* Breadcrumb-style page title */}
              <div className="hidden sm:flex items-center gap-1.5 text-sm">
                <span className="text-muted-foreground">Brivano</span>
                <span className="text-muted-foreground/40">/</span>
                <span className="font-medium text-foreground">
                   {(isRealtor && !isAdmin
                     ? realEstateNavItems.find((i) => {
                         if (i.name === "Outreach") return ["/dashboard/outreach", "/dashboard/campaigns", "/dashboard/sequences", "/dashboard/templates"].includes(location.pathname);
                         return location.pathname === i.href.split("?")[0];
                       })?.name
                     : navSections.flatMap(s => s.items).find(i => location.pathname === i.href)?.name) ||
                   (location.pathname.includes('admin') ? 'Admin' : 'Dashboard')}
                </span>
              </div>
            </div>
            <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
              <AssistantTopButton />
              <NotificationBell />
              <div className="hidden md:block"><ThemeToggle /></div>
              <RemainingCredits />
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className={`min-w-0 overflow-x-hidden p-4 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-4 lg:p-6 ${fullWidth ? '' : 'max-w-[1600px]'} mx-auto`}>{children}</main>
      </div>

      <MobileRealEstateNav onSignOut={handleSignOut} isRealtor={isRealtor} isAdmin={isAdmin} isClient={isClient} allowedNav={allowedNav} />

      {!location.pathname.startsWith('/client') && <AssistantPanel />}
    </div>
  );
};

export default DashboardLayout;
