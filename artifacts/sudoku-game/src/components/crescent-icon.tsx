import { forwardRef, type SVGProps } from "react";

type CrescentIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a crescent arc of cards around two foundation piles,
 * matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const Crescent = forwardRef<SVGSVGElement, CrescentIconProps>(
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
      {/* Crescent arc of tableau piles */}
      <path d="M4 9l1.5-2.5L7 9" />
      <path d="M8.5 10.5l1.5-2 1.5 2" />
      <path d="M13 11.5l1.5-1.5 1.5 1.5" />
      <path d="M17 10.5l1.5-2 1.5 2" />
      <path d="M4 14l1.5-2 1.5 2" opacity="0.6" />
      <path d="M8.5 15.5l1.5-1.5 1.5 1.5" opacity="0.6" />
      <path d="M13 16.5l1.5-1 1.5 1" opacity="0.6" />
      <path d="M17 15.5l1.5-1.5 1.5 1.5" opacity="0.6" />
      {/* Foundations */}
      <rect x="9.5" y="17.5" width="5" height="4" rx="0.8" />
    </svg>
  ),
);
Crescent.displayName = "Crescent";
