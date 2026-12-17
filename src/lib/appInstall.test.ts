import { describe, expect, test } from "bun:test";
import { detectInstallPlatform, installSteps, isRunningInstalled } from "./appInstall";

describe("Brivano app installation", () => {
  test("recognizes iPhones and iPads, including iPads reporting a Mac", () => {
    expect(detectInstallPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe("ios");
    expect(detectInstallPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", 5)).toBe("ios");
  });

  test("recognizes Android without confusing it for iOS", () => {
    expect(detectInstallPlatform("Mozilla/5.0 (Linux; Android 15; Pixel 9)")).toBe("android");
    expect(detectInstallPlatform("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("other");
  });

  test("recognizes browser and iOS standalone modes", () => {
    expect(isRunningInstalled(true, false)).toBe(true);
    expect(isRunningInstalled(false, true)).toBe(true);
    expect(isRunningInstalled(false, false)).toBe(false);
  });

  test("gives device-specific home-screen steps", () => {
    expect(installSteps("ios")).toContain("Choose Add to Home Screen.");
    expect(installSteps("android")).toContain("Tap Install app or Add to Home screen.");
    expect(installSteps("other")[0]).toBe("Open your browser menu.");
  });
});
