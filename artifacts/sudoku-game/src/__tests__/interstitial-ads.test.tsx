// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const capacitor = vi.hoisted(() => ({
  isNativePlatform: vi.fn(() => true),
  getPlatform: vi.fn(() => "android"),
  showAfterGame: vi.fn(async () => {}),
  setNativeAdVisible: vi.fn(async () => undefined),
}));
const adsConfiguration = vi.hoisted(() => ({
  getAdsConfiguration: vi.fn(async () => ({
    banner: true,
    interstitial: true,
    rewarded: true,
    rewardedInterstitial: true,
    native: true,
    appOpen: false,
  })),
}));

vi.mock("@capacitor/core", () => ({
  Capacitor: {
    isNativePlatform: capacitor.isNativePlatform,
    getPlatform: capacitor.getPlatform,
  },
  registerPlugin: () => ({
    showAfterGame: capacitor.showAfterGame,
    setPortalAdVisible: capacitor.setNativeAdVisible,
  }),
}));

vi.mock("../lib/ad-configuration", () => ({
  getAdsConfiguration: adsConfiguration.getAdsConfiguration,
}));

import { useInterstitialAfterGame } from "../lib/interstitial-ads";

afterEach(() => {
  localStorage.clear();
  capacitor.isNativePlatform.mockReturnValue(true);
  capacitor.getPlatform.mockReturnValue("android");
  capacitor.showAfterGame.mockClear();
  capacitor.setNativeAdVisible.mockClear();
  capacitor.setNativeAdVisible.mockResolvedValue(undefined);
  adsConfiguration.getAdsConfiguration.mockClear();
  adsConfiguration.getAdsConfiguration.mockResolvedValue({
    banner: true,
    interstitial: true,
    rewarded: true,
    rewardedInterstitial: true,
    native: true,
    appOpen: false,
  });
});

describe("useInterstitialAfterGame", () => {
  it("requests one ad per completed-game pair under the frequency cap", async () => {
    localStorage.clear();
    const { rerender } = renderHook(
      ({ isComplete, isPlaying }) => useInterstitialAfterGame(isComplete, isPlaying),
      { initialProps: { isComplete: false, isPlaying: false } },
    );

    rerender({ isComplete: false, isPlaying: true });
    rerender({ isComplete: true, isPlaying: false });
    rerender({ isComplete: true, isPlaying: false });
    await waitFor(() =>
      expect(localStorage.getItem("brain-games-interstitial-games")).toBe("1"),
    );
    expect(capacitor.showAfterGame).not.toHaveBeenCalled();

    rerender({ isComplete: false, isPlaying: false });
    rerender({ isComplete: false, isPlaying: true });
    rerender({ isComplete: true, isPlaying: false });
    await waitFor(() => expect(capacitor.showAfterGame).toHaveBeenCalledTimes(1));
  });

  it("does not show an ad for a result that was already complete at mount", () => {
    renderHook(() => useInterstitialAfterGame(true, false));

    expect(capacitor.showAfterGame).not.toHaveBeenCalled();
  });

  it("only requests ads on Android", async () => {
    const { rerender } = renderHook(
      ({ isComplete, isPlaying }) => useInterstitialAfterGame(isComplete, isPlaying),
      { initialProps: { isComplete: false, isPlaying: false } },
    );
    capacitor.getPlatform.mockReturnValue("ios");

    await act(async () => {
      rerender({ isComplete: false, isPlaying: true });
      rerender({ isComplete: true, isPlaying: false });
    });

    expect(capacitor.showAfterGame).not.toHaveBeenCalled();
  });

  it("does not request the interstitial ad when interstitials are disabled", async () => {
    adsConfiguration.getAdsConfiguration.mockResolvedValue({
      banner: true,
      interstitial: false,
      rewarded: true,
      rewardedInterstitial: true,
      native: true,
      appOpen: false,
    });
    const { rerender } = renderHook(
      ({ isComplete, isPlaying }) => useInterstitialAfterGame(isComplete, isPlaying),
      { initialProps: { isComplete: false, isPlaying: false } },
    );

    rerender({ isComplete: false, isPlaying: true });
    rerender({ isComplete: true, isPlaying: false });
    await waitFor(() => expect(adsConfiguration.getAdsConfiguration).toHaveBeenCalled());

    expect(capacitor.showAfterGame).not.toHaveBeenCalled();
  });

  it("shows the native card on game home and result and hides it during play", async () => {
    const { rerender, unmount } = renderHook(
      ({ isComplete, isPlaying }) => useInterstitialAfterGame(isComplete, isPlaying),
      { initialProps: { isComplete: false, isPlaying: false } },
    );

    await waitFor(() =>
      expect(capacitor.setNativeAdVisible).toHaveBeenCalledWith({ visible: true }),
    );

    rerender({ isComplete: false, isPlaying: true });
    expect(capacitor.setNativeAdVisible).toHaveBeenLastCalledWith({ visible: false });

    rerender({ isComplete: true, isPlaying: false });
    await waitFor(() =>
      expect(capacitor.setNativeAdVisible).toHaveBeenLastCalledWith({ visible: true }),
    );

    unmount();
    expect(capacitor.setNativeAdVisible).toHaveBeenLastCalledWith({ visible: false });
  });
});
