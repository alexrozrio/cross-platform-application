import { forwardRef, type SVGProps } from "react";

type NonogramIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a small nonogram grid with run-length clue badges,
 * matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const Nonogram = forwardRef<SVGSVGElement, NonogramIconProps>(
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
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
      <rect x="10" y="10" width="4" height="4" rx="0.5" fill="currentColor" stroke="none" />
      <rect x="4.5" y="4.5" width="3" height="3" rx="0.5" fill="currentColor" stroke="none" />
      <rect x="16.5" y="16.5" width="3" height="3" rx="0.5" fill="currentColor" stroke="none" />
    </svg>
  ),
);
Nonogram.displayName = "Nonogram";
