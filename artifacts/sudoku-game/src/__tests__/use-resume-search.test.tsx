// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { useResumeSearch } from "../hooks/use-resume-search";

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
});

function ResumeProbe() {
  const { search, resumeNonce, requestResume } = useResumeSearch();
  useEffect(() => {
    if (new URLSearchParams(search).get("resume") === "1") {
      document.body.dataset.resumeRuns = String(Number(document.body.dataset.resumeRuns ?? "0") + 1);
    }
  }, [search, resumeNonce]);
  return <button onClick={() => requestResume("/maze?resume=1")}>Resume Maze</button>;
}

describe("useResumeSearch", () => {
  it("re-runs the resume effect even when ?resume=1 is already in the URL", () => {
    delete document.body.dataset.resumeRuns;
    render(<ResumeProbe />);
    expect(document.body.dataset.resumeRuns).toBeUndefined();

    fireEvent.click(screen.getByRole("button", { name: "Resume Maze" }));
    expect(document.body.dataset.resumeRuns).toBe("1");

    // Simulate returning to the home view without clearing the URL, then tapping Resume again.
    fireEvent.click(screen.getByRole("button", { name: "Resume Maze" }));
    expect(document.body.dataset.resumeRuns).toBe("2");
  });
});
