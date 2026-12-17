export type InstallPlatform = "ios" | "android" | "other";

export function detectInstallPlatform(userAgent: string, maxTouchPoints = 0): InstallPlatform {
  const appleMobile = /iPad|iPhone|iPod/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);
  if (appleMobile) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "other";
}

export function isRunningInstalled(displayModeStandalone: boolean, navigatorStandalone?: boolean): boolean {
  return displayModeStandalone || navigatorStandalone === true;
}

export function installSteps(platform: InstallPlatform): string[] {
  if (platform === "ios") {
    return [
      "Open Brivano in Safari.",
      "Tap the Share button in the browser toolbar.",
      "Choose Add to Home Screen.",
      "Tap Add to place Brivano on your home screen.",
    ];
  }
  if (platform === "android") {
    return [
      "Open the browser menu.",
      "Tap Install app or Add to Home screen.",
      "Confirm Install to place Brivano on your home screen.",
    ];
  }
  return [
    "Open your browser menu.",
    "Choose Install Brivano or Add to Home Screen when shown.",
    "If neither option appears, use your browser's bookmark or home-screen controls.",
  ];
}
