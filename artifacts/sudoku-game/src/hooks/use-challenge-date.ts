import { useCallback, useEffect, useState } from "react";
import { useSearch } from "wouter";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function dateFromSearch(search: string): string {
  const d = new URLSearchParams(search).get("date");
  return d && DATE_RE.test(d) ? d : "";
}

export function useChallengeDate() {
  const search = useSearch();
  const [challengeDate, setChallengeDateState] = useState(() => dateFromSearch(search));

  useEffect(() => {
    setChallengeDateState(dateFromSearch(search));
  }, [search]);

  const setChallengeDate = useCallback((value: string) => {
    const next = DATE_RE.test(value) ? value : "";
    setChallengeDateState(next);
    if (typeof window === "undefined") return;
    try {
      const url = new URL(window.location.href);
      if (next) url.searchParams.set("date", next);
      else url.searchParams.delete("date");
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    } catch {
      // ignore history failures (e.g. restricted webviews)
    }
  }, []);

  return [challengeDate, setChallengeDate] as const;
}
