import { forwardRef, type SVGProps } from "react";

type BallSortIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a test tube holding sorted balls, matching the 24x24
 * stroke=currentColor conventions used across the app.
 */
export const BallSort = forwardRef<SVGSVGElement, BallSortIconProps>(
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
      <path d="M9.5 2v5.2L4.7 17.6A2.4 2.4 0 0 0 6.8 21h10.4a2.4 2.4 0 0 0 2.1-3.4L14.5 7.2V2" />
      <path d="M8 2h8" />
      <circle cx="9.6" cy="17.4" r="1.5" />
      <circle cx="12" cy="14.8" r="1.5" />
      <circle cx="14.4" cy="12.2" r="1.5" />
    </svg>
  ),
);
BallSort.displayName = "BallSort";
