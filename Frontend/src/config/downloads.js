/**
 * Centralized release metadata and desktop installer URLs for Noqta.
 * Swap `url`, `sha256`, `size`, and `buildDate` here to point to real release artifacts.
 */

export const RELEASE_INFO = {
  version: "v1.0.0",
  shortVersion: "v1.0",
  channel: "STABLE",
  buildDate: "2026-12-24",
  schoolYear: "2026/2027",
  releaseNotesUrl: "#download",
};

export const DOWNLOAD_TARGETS = [
  {
    id: "windows",
    os: "Windows",
    label: "Windows (.exe)",
    shortExt: ".exe",
    arch: "x64 · Windows 10/11",
    size: "74.2 MB",
    filename: "Noqta-1.0.0-Setup-x64.exe",
    url: "https://github.com/noqta-app/noqta/releases/download/v1.0.0/Noqta-1.0.0-Setup-x64.exe",
    sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  },
  {
    id: "linux",
    os: "Linux",
    label: "Linux (.AppImage)",
    shortExt: ".AppImage",
    arch: "x86_64 · AppImage",
    size: "68.9 MB",
    filename: "Noqta-1.0.0-x86_64.AppImage",
    url: "https://github.com/noqta-app/noqta/releases/download/v1.0.0/Noqta-1.0.0-x86_64.AppImage",
    sha256: "8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4",
  },
  {
    id: "macos",
    os: "macOS",
    label: "macOS (.dmg)",
    shortExt: ".dmg",
    arch: "Universal · Apple Silicon & Intel",
    size: "71.5 MB",
    filename: "Noqta-1.0.0-Universal.dmg",
    url: "https://github.com/noqta-app/noqta/releases/download/v1.0.0/Noqta-1.0.0-Universal.dmg",
    sha256: "2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae",
  },
];

export function detectOsId() {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return "windows";
  }
  const platform = (
    navigator.userAgentData?.platform ||
    navigator.platform ||
    navigator.userAgent ||
    ""
  ).toLowerCase();

  if (platform.includes("mac")) return "macos";
  if (platform.includes("linux") || platform.includes("x11")) return "linux";
  return "windows";
}

export function getDownloadTargetById(id) {
  return DOWNLOAD_TARGETS.find((item) => item.id === id) || DOWNLOAD_TARGETS[0];
}
