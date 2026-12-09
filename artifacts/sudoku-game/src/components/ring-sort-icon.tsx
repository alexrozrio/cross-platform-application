import { forwardRef, type SVGProps } from "react";

type RingSortIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — rings stacked on a peg, matching the 24x24
 * stroke=currentColor conventions used across the app.
 */
export const RingSort = forwardRef<SVGSVGElement, RingSortIconProps>(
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
      <path d="M12 3v18" />
      <path d="M8.5 21h7" />
      <circle cx="12" cy="7" r="3.2" />
      <circle cx="12" cy="12" r="3.2" />
      <circle cx="12" cy="17" r="3.2" />
    </svg>
  ),
);
RingSort.displayName = "RingSort";
