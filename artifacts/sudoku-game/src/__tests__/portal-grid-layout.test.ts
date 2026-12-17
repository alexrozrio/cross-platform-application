import { describe, expect, it } from "vitest";
import { portalMobileRowSizes } from "../lib/portal-grid-layout";

describe("portal mobile grid row sizes", () => {
  it.each([
    [1, [1]],
    [2, [2]],
    [3, [3]],
    [4, [2, 2]],
    [5, [2, 3]],
    [6, [3, 3]],
    [7, [2, 2, 3]],
    [8, [2, 3, 3]],
    [9, [3, 3, 3]],
    [10, [2, 2, 3, 3]],
    [11, [2, 3, 3, 3]],
  ])("balances %i games into rows of %s", (count, expected) => {
    expect(portalMobileRowSizes(count)).toEqual(expected);
  });

  it("returns no rows for an empty category", () => {
    expect(portalMobileRowSizes(0)).toEqual([]);
  });
});
