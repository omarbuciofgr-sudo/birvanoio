import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, Download, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  detectInstallPlatform,
  installSteps,
  isRunningInstalled,
  type InstallPlatform,
} from "@/lib/appInstall";
import { cn } from "@/lib/utils";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

interface AppInstallContextValue {
  installed: boolean;
  promptAvailable: boolean;
  showInstallTip: boolean;
  requestInstall: () => Promise<void>;
  dismissInstallTip: () => void;
}

const defaultContextValue: AppInstallContextValue = {
  installed: false,
  promptAvailable: false,
  showInstallTip: false,
  requestInstall: async () => undefined,
  dismissInstallTip: () => undefined,
};

const AppInstallContext = createContext<AppInstallContextValue>(defaultContextValue);
const INSTALL_DISMISSED_KEY = "brivano:install-tip-dismissed-v2";

function currentInstallState() {
  if (typeof window === "undefined") return false;
  const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean };
  return isRunningInstalled(
    window.matchMedia("(display-mode: standalone)").matches,
    navigatorWithStandalone.standalone,
  );
}

function readDismissed() {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(INSTALL_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function AppInstallProvider({ children }: { children: ReactNode }) {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(currentInstallState);
  const [dismissed, setDismissed] = useState(readDismissed);
  const [helpOpen, setHelpOpen] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>("other");

  useEffect(() => {
    setPlatform(detectInstallPlatform(navigator.userAgent, navigator.maxTouchPoints));
    const displayMode = window.matchMedia("(display-mode: standalone)");
    const capture = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const installedListener = () => {
      setInstalled(true);
      setInstallPrompt(null);
      setHelpOpen(false);
    };
    const displayModeListener = () => setInstalled(currentInstallState());
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", installedListener);
    displayMode.addEventListener("change", displayModeListener);
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", installedListener);
      displayMode.removeEventListener("change", displayModeListener);
    };
  }, []);

  const dismissInstallTip = useCallback(() => {
    setDismissed(true);
    try {
      window.localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
    } catch {
      // The tip can still be dismissed for this session when storage is unavailable.
    }
  }, []);

  const requestInstall = useCallback(async () => {
    if (installed) return;
    if (!installPrompt) {
      setHelpOpen(true);
      return;
    }
    const promptEvent = installPrompt;
    setInstallPrompt(null);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
        setDismissed(true);
      }
    } catch {
      setHelpOpen(true);
    }
  }, [installPrompt, installed]);

  const value = useMemo<AppInstallContextValue>(() => ({
    installed,
    promptAvailable: Boolean(installPrompt),
    showInstallTip: !installed && !dismissed,
    requestInstall,
    dismissInstallTip,
  }), [dismissed, dismissInstallTip, installPrompt, installed, requestInstall]);

  const steps = installSteps(platform);

  return (
    <AppInstallContext.Provider value={value}>
      {children}
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl p-5 sm:p-6">
          <DialogHeader>
            <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm sm:mx-0">
              <img src="/brivano-icon-192.png" alt="" className="h-full w-full object-cover" />
            </div>
            <DialogTitle>Install Brivano</DialogTitle>
            <DialogDescription>
              Add Brivano to your home screen for one-tap access to your owners, leads, and follow-ups.
            </DialogDescription>
          </DialogHeader>
          <ol className="space-y-3">
            {steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {index + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
          {platform === "ios" && (
            <div className="flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
              <Share className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p>The Share button looks like a square with an upward arrow. The Add to Home Screen option may be inside the More menu.</p>
            </div>
          )}
          <p className="text-xs text-muted-foreground">You will sign in with the same Brivano account. An internet connection is still required.</p>
          <DialogFooter>
            <Button type="button" className="min-h-11 w-full sm:w-auto" onClick={() => setHelpOpen(false)}>Got it</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppInstallContext.Provider>
  );
}

export function useAppInstall() {
  return useContext(AppInstallContext);
}

export function InstallAppButton({ className, onClick }: { className?: string; onClick?: () => void }) {
  const { installed, requestInstall } = useAppInstall();
  return (
    <Button
      type="button"
      variant={installed ? "secondary" : "default"}
      className={cn("min-h-11 gap-2", className)}
      disabled={installed}
      onClick={() => {
        onClick?.();
        void requestInstall();
      }}
    >
      {installed ? <Check className="h-4 w-4" /> : <Download className="h-4 w-4" />}
      {installed ? "Brivano installed" : "Install Brivano"}
    </Button>
  );
}
