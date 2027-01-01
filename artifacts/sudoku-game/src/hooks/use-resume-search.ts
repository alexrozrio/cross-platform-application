import { useCallback, useState } from "react";
import { useLocation, useSearch } from "wouter";

/**
 * Wouter's useSearch only re-renders when location.search actually changes.
 * A game's in-page Resume button can be tapped again after returning to the
 * home view while "?resume=1" is still in the URL, so every resume click also
 * bumps a nonce that the page's resume effect depends on.
 */
export function useResumeSearch() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const [resumeNonce, setResumeNonce] = useState(0);
  const requestResume = useCallback((to: string) => {
    setLocation(to);
    setResumeNonce((value) => value + 1);
  }, [setLocation]);
  return { search, resumeNonce, requestResume };
}
