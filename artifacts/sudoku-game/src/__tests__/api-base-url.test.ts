// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

const capacitor = vi.hoisted(() => ({
  isNativePlatform: vi.fn(() => false),
}));

vi.mock("@capacitor/core", () => ({ Capacitor: capacitor }));

import { getConfiguredApiBaseUrl } from "../lib/api-base-url";

const LIVE_API = "https://cross-platform-application.onrender.com";

afterEach(() => {
  vi.unstubAllEnvs();
  capacitor.isNativePlatform.mockReturnValue(false);
});

describe("configured API base URL", () => {
  it("uses the configured shared API for production builds opened locally", () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_API_BASE_URL_LOCAL", "");
    vi.stubEnv("VITE_API_BASE_URL", LIVE_API);

    expect(getConfiguredApiBaseUrl()).toBe(LIVE_API);
  });

  it("keeps an explicitly configured API URL for local production builds", () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_API_BASE_URL_LOCAL", "https://api.example.test/");
    vi.stubEnv("VITE_API_BASE_URL", "");

    expect(getConfiguredApiBaseUrl()).toBe("https://api.example.test");
  });

  it("keeps browser development requests same-origin for the Vite proxy", () => {
    vi.stubEnv("DEV", true);
    vi.stubEnv("VITE_API_BASE_URL_LOCAL", "");
    vi.stubEnv("VITE_API_BASE_URL", "");

    expect(getConfiguredApiBaseUrl()).toBeNull();
  });

  it("keeps the deployed API default for native builds on localhost", () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_API_BASE_URL_LOCAL", "");
    vi.stubEnv("VITE_API_BASE_URL", "");
    capacitor.isNativePlatform.mockReturnValue(true);

    expect(getConfiguredApiBaseUrl()).toBe(LIVE_API);
  });

  it.each([
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://10.0.2.2:8080",
    "http://192.168.1.10:8080",
    "   ",
  ])("ignores local native build override %s", (localOverride) => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_API_BASE_URL_LOCAL", localOverride);
    vi.stubEnv("VITE_API_BASE_URL", localOverride);
    capacitor.isNativePlatform.mockReturnValue(true);

    expect(getConfiguredApiBaseUrl()).toBe(LIVE_API);
  });

  it("ignores VITE_API_BASE_URL_LOCAL even when VITE_API_BASE_URL is live", () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_API_BASE_URL_LOCAL", "http://localhost:8080");
    vi.stubEnv("VITE_API_BASE_URL", LIVE_API);
    capacitor.isNativePlatform.mockReturnValue(true);

    expect(getConfiguredApiBaseUrl()).toBe(LIVE_API);
  });

  it("allows a live HTTPS API override for native builds", () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_API_BASE_URL_LOCAL", "http://localhost:8080");
    vi.stubEnv("VITE_API_BASE_URL", "https://api.example.test/");
    capacitor.isNativePlatform.mockReturnValue(true);

    expect(getConfiguredApiBaseUrl()).toBe("https://api.example.test");
  });
});
