import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  CreditCard,
  Handshake,
  Home,
  House,
  Kanban,
  MoreHorizontal,
  PhoneCall,
  Search,
  Send,
  Settings,
  Users,
  Workflow,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/ThemeToggle";
import { InstallAppButton, useAppInstall } from "@/components/AppInstall";
import { cn } from "@/lib/utils";

const realEstateTabs = [
  { label: "Home", href: "/dashboard", icon: Home },
  { label: "Find Owners", href: "/dashboard/scraper?tab=real-estate", icon: House },
  { label: "My Leads", href: "/dashboard/leads", icon: Users },
  { label: "Outreach", href: "/dashboard/outreach", icon: Send },
] as const;

const generalTabs = [
  { label: "Home", href: "/dashboard", icon: Home },
  { label: "Scout", href: "/dashboard/scraper", icon: Search },
  { label: "My Leads", href: "/dashboard/leads", icon: Users },
  { label: "Outreach", href: "/dashboard/outreach", icon: Send },
] as const;

const outreachPaths = ["/dashboard/outreach", "/dashboard/campaigns", "/dashboard/sequences", "/dashboard/templates"];

type MobileNavProps = {
  onSignOut: () => void;
  isRealtor: boolean;
  isAdmin: boolean;
  isClient: boolean;
  allowedNav?: ReadonlySet<string> | null;
};

export function MobileRealEstateNav({ onSignOut, isRealtor, isAdmin, isClient, allowedNav }: MobileNavProps) {
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const { showInstallTip, requestInstall, dismissInstallTip } = useAppInstall();
  const tabs = isRealtor ? realEstateTabs : generalTabs;

  const canOpen = (href: string) => isAdmin || !allowedNav || allowedNav.has(href.split("?")[0]);
  const moreItems = [
    isRealtor
      ? { label: "Deals", href: "/dashboard/deals", icon: Handshake }
      : { label: "Accounts", href: "/dashboard/accounts", icon: Building2 },
    { label: "Lead Pipeline", href: "/dashboard/pipeline", icon: Kanban },
    { label: "Call Tracking", href: "/dashboard/call-tracking", icon: PhoneCall },
    { label: "Follow-Ups", href: "/dashboard/follow-ups", icon: CalendarClock },
    { label: "Playbook", href: "/dashboard/playbook", icon: BookOpen },
    isRealtor
      ? { label: "My Results", href: "/dashboard/results", icon: BarChart3 }
      : { label: "Reports", href: "/dashboard/reports", icon: BarChart3 },
    { label: "Enrichment Tools", href: "/dashboard/tools", icon: Wrench },
    { label: "Automations", href: "/dashboard/automations", icon: Workflow },
    ...(isClient ? [{ label: "Client Leads", href: "/client/leads", icon: Briefcase }] : []),
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
    { label: "Billing", href: "/dashboard/billing", icon: CreditCard },
    ...(isAdmin ? [{ label: "Provider Usage", href: "/admin/provider-usage", icon: BarChart3 }] : []),
  ].filter((item) => isRealtor || canOpen(item.href));

  const isActive = (label: string, href: string) => {
    if (label === "Outreach") return outreachPaths.includes(location.pathname);
    const path = href.split("?")[0];
    if (label === "My Leads") return location.pathname.startsWith("/dashboard/leads");
    if (label === "Find Owners") return location.pathname === path || location.pathname.startsWith("/dashboard/owners");
    return location.pathname === path;
  };

  return (
    <>
      {showInstallTip && (
        <section
          aria-label="Install Brivano"
          className="fixed inset-x-3 z-40 rounded-xl border border-border/70 bg-background/98 p-3.5 shadow-xl backdrop-blur-xl md:hidden bottom-[calc(4.75rem+env(safe-area-inset-bottom))]"
        >
          <div className="flex items-center gap-3">
            <img src="/brivano-icon-192.png" alt="" className="h-11 w-11 shrink-0 rounded-xl border border-border/50" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Keep Brivano one tap away</p>
              <p className="mt-0.5 text-xs leading-5 text-muted-foreground">Add the app icon to your home screen.</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button size="sm" className="min-h-11" onClick={() => void requestInstall()}>Install app</Button>
            <Button size="sm" variant="ghost" className="min-h-11" onClick={dismissInstallTip}>Not now</Button>
          </div>
        </section>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border/70 bg-background/95 backdrop-blur-xl md:hidden" aria-label="Main navigation">
        <div className="grid grid-cols-5 px-1 pb-[env(safe-area-inset-bottom)]">
          {tabs.map(({ label, href, icon: Icon }) => {
            const active = isActive(label, href);
            return (
              <Link
                key={href}
                to={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[64px] min-w-0 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-b-full bg-primary" />}
                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.8} />
                <span className="max-w-full truncate">{label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-haspopup="dialog"
            className={cn(
              "relative flex min-h-[64px] min-w-0 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium",
              moreOpen || moreItems.some((item) => location.pathname === item.href) ? "text-primary" : "text-muted-foreground",
            )}
          >
            <MoreHorizontal className="h-5 w-5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="max-h-[88dvh] overflow-y-auto rounded-t-2xl px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:hidden">
          <SheetHeader className="text-left">
            <SheetTitle>More</SheetTitle>
            <SheetDescription>Tools, installation, and account options</SheetDescription>
          </SheetHeader>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {moreItems.map(({ label, href, icon: Icon }) => (
              <Button
                key={href}
                asChild
                variant="ghost"
                className="h-auto min-h-[68px] flex-col items-start justify-center gap-2 whitespace-normal border border-border/50 bg-card/60 px-3 py-2.5 text-left"
                onClick={() => setMoreOpen(false)}
              >
                <Link to={href}>
                  <Icon className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs font-medium">{label}</span>
                </Link>
              </Button>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-border/60 pt-4">
            <InstallAppButton className="w-full" onClick={() => setMoreOpen(false)} />
            <div className="flex min-h-11 items-center justify-between rounded-md px-3 text-sm">
              <span>Appearance</span>
              <ThemeToggle />
            </div>
            <Button variant="outline" className="min-h-11 w-full" onClick={onSignOut}>Sign out</Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
