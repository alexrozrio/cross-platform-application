import { forwardRef, type SVGProps } from "react";

type TripeaksIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — three card peaks, matching the 24x24
 * stroke=currentColor conventions used across the app.
 */
export const Tripeaks = forwardRef<SVGSVGElement, TripeaksIconProps>(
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
      {/* Three peak tips */}
      <path d="M5 8l2-3 2 3" />
      <path d="M11 8l2-3 2 3" />
      <path d="M17 8l2-3 2 3" />
      {/* Peak shoulders */}
      <path d="M4 11l3-3M8 11l2-2M14 11l2-2M18 11l3-3" opacity="0.6" />
      {/* Base row */}
      <path d="M3 15h18" opacity="0.6" />
      {/* Waste card */}
      <rect x="19" y="16" width="4" height="5" rx="0.8" />
    </svg>
  ),
);
Tripeaks.displayName = "Tripeaks";
