// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";
import { GameActionBar } from "../components/game-stats-bar";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mockActionBarMeasurements(primaryWidth: number, wide = true) {
  vi.stubGlobal("matchMedia", () => ({
    matches: wide,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.stubGlobal("ResizeObserver", undefined);

  vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function (this: HTMLElement) {
    return [this.getBoundingClientRect()] as unknown as DOMRectList;
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const width = Number(this.dataset.testWidth ?? 0);
    return { width, height: 40, top: 0, right: width, bottom: 40, left: 0, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
  });
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (this: HTMLElement) {
    if (this.getAttribute("data-game-action-bar") === "primary") return primaryWidth;
    return this.dataset.testWidth ? Number(this.dataset.testWidth) : 0;
  });
}

function renderActionBars() {
  return render(
    <main>
      <GameActionBar placement="primary">
        <button data-test-width="100">Primary</button>
      </GameActionBar>
      <GameActionBar placement="secondary">
        <button data-test-width="80">Secondary</button>
      </GameActionBar>
    </main>,
  ).container;
}

function renderTwoSecondaryActions() {
  return render(
    <main>
      <GameActionBar placement="primary">
        <button data-test-width="100">Primary</button>
      </GameActionBar>
      <GameActionBar placement="secondary">
        <button data-test-width="30">First secondary</button>
        <button data-test-width="30">Second secondary</button>
      </GameActionBar>
    </main>,
  ).container;
}

describe("GameActionBar responsive promotion", () => {
  it("promotes secondary actions when the combined row fits on a wide screen", async () => {
    mockActionBarMeasurements(200);
    const container = renderActionBars();
    const primary = container.querySelector('[data-game-action-bar="primary"]') as HTMLElement;
    const secondary = container.querySelector('[data-game-action-bar="secondary"]') as HTMLElement;
    const secondaryButton = container.querySelector('[data-test-width="80"]') as HTMLElement;

    await waitFor(() => expect(primary.contains(secondaryButton)).toBe(true));
    expect(secondary.dataset.gameActionPromoted).toBe("true");
  });

  it("keeps secondary actions below the game when the combined row does not fit", async () => {
    mockActionBarMeasurements(170);
    const container = renderActionBars();
    const primary = container.querySelector('[data-game-action-bar="primary"]') as HTMLElement;
    const secondary = container.querySelector('[data-game-action-bar="secondary"]') as HTMLElement;
    const secondaryButton = container.querySelector('[data-test-width="80"]') as HTMLElement;

    await waitFor(() => expect(secondary.contains(secondaryButton)).toBe(true));
    expect(secondary.dataset.gameActionPromoted).toBeUndefined();
  });

  it("does not promote actions from a hidden responsive bar as zero-width items", () => {
    mockActionBarMeasurements(170);
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function (this: HTMLElement) {
      if (this.closest('[data-game-action-bar="secondary"]')) return [] as unknown as DOMRectList;
      return [this.getBoundingClientRect()] as unknown as DOMRectList;
    });

    const container = renderActionBars();
    const primary = container.querySelector('[data-game-action-bar="primary"]') as HTMLElement;
    const secondary = container.querySelector('[data-game-action-bar="secondary"]') as HTMLElement;
    const secondaryButton = container.querySelector('[data-test-width="80"]') as HTMLElement;

    expect(primary.contains(secondaryButton)).toBe(false);
    expect(secondary.contains(secondaryButton)).toBe(true);
    expect(secondary.dataset.gameActionPromoted).toBeUndefined();
  });

  it("promotes mobile actions when the complete group fits", async () => {
    mockActionBarMeasurements(300, false);
    const container = renderActionBars();
    const primary = container.querySelector('[data-game-action-bar="primary"]') as HTMLElement;
    const secondary = container.querySelector('[data-game-action-bar="secondary"]') as HTMLElement;
    const secondaryButton = container.querySelector('[data-test-width="80"]') as HTMLElement;

    await waitFor(() => expect(primary.contains(secondaryButton)).toBe(true));
    expect(secondary.dataset.gameActionPromoted).toBe("true");
  });

  it("fills the remaining mobile row in order and leaves later actions below", async () => {
    mockActionBarMeasurements(150, false);
    const container = renderTwoSecondaryActions();
    const primary = container.querySelector('[data-game-action-bar="primary"]') as HTMLElement;
    const secondary = container.querySelector('[data-game-action-bar="secondary"]') as HTMLElement;
    const first = container.querySelector('[data-test-width="30"]') as HTMLElement;
    const second = container.querySelectorAll('[data-test-width="30"]')[1] as HTMLElement;

    await waitFor(() => expect(primary.contains(first)).toBe(true));
    expect(secondary.contains(second)).toBe(true);
    expect(secondary.dataset.gameActionPromoted).toBe("true");
  });

  it("keeps desktop promotion all-or-nothing when only the first action fits", async () => {
    mockActionBarMeasurements(150);
    const container = renderTwoSecondaryActions();
    const primary = container.querySelector('[data-game-action-bar="primary"]') as HTMLElement;
    const secondary = container.querySelector('[data-game-action-bar="secondary"]') as HTMLElement;
    const actions = container.querySelectorAll('[data-test-width="30"]');

    await waitFor(() => expect(secondary.contains(actions[0])).toBe(true));
    expect(primary.contains(actions[0])).toBe(false);
    expect(secondary.contains(actions[1])).toBe(true);
  });
});
