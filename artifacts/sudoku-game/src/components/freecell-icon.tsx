import { forwardRef, type SVGProps } from "react";

type FreecellIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a card moving into free cells, matching the
 * 24x24 stroke=currentColor conventions used across the app.
 */
export const Freecell = forwardRef<SVGSVGElement, FreecellIconProps>(
  ({ size = 24, ...props }, ref) => (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect x="3" y="9" width="8" height="11" rx="1.5" />
      <path d="M5.5 12.5h3M5.5 15.5h3" />
      <rect x="14" y="3.5" width="4" height="4" rx="1" />
      <rect x="14" y="9.5" width="4" height="4" rx="1" />
      <rect x="14" y="15.5" width="4" height="4" rx="1" />
      <path d="M11 13.5h3" />
    </svg>
  ),
);
Freecell.displayName = "Freecell";
