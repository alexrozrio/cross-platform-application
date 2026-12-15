import { forwardRef, type SVGProps } from "react";

type ShikakuIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a rectangle partition grid with a "4" clue,
 * matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const Shikaku = forwardRef<SVGSVGElement, ShikakuIconProps>(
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
      <rect x="3" y="3" width="18" height="18" rx="1" />
      <path d="M3 9h18" />
      <path d="M9 9v12" />
      <path d="M15 9v6" />
      <path d="M15 15h6" />
      <path d="M9 15v6" />
    </svg>
  ),
);
Shikaku.displayName = "Shikaku";
