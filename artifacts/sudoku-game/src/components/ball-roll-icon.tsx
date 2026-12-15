import { forwardRef, type SVGProps } from "react";

type BallRollIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a ball beside a curved path ending at a goal ring,
 * matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const BallRoll = forwardRef<SVGSVGElement, BallRollIconProps>(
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
      <path d="M4 20 C 4 12, 9 8, 14 8" />
      <circle cx="5" cy="21" r="2" />
      <circle cx="16.5" cy="6.5" r="4.5" />
      <circle cx="16.5" cy="6.5" r="1.4" fill="currentColor" stroke="none" />
      <path d="M20.5 3.5a5 5 0 0 1 0 6" opacity="0.55" />
    </svg>
  ),
);
BallRoll.displayName = "BallRoll";
