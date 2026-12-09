import { forwardRef, type SVGProps } from "react";

type TrafficJamIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a top-down car with an exit arrow, matching the
 * 24x24 stroke=currentColor conventions used across the app.
 */
export const TrafficJam = forwardRef<SVGSVGElement, TrafficJamIconProps>(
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
      {/* car body — rounded rectangle with cabin */}
      <rect x="7" y="3" width="10" height="18" rx="3" />
      <path d="M10 7h4" />
      <path d="M10 17h4" />
      {/* exit arrow leaving the top */}
      <path d="M16.5 1.5 12 6l-4.5-4.5" />
    </svg>
  ),
);
TrafficJam.displayName = "TrafficJam";
