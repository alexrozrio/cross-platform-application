import { forwardRef, type SVGProps } from "react";

type BoltSortIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a nut and a bolt stacked on a peg, matching the
 * 24x24 stroke=currentColor conventions used across the app.
 */
export const BoltSort = forwardRef<SVGSVGElement, BoltSortIconProps>(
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
      <path d="M12 2.5v19" />
      <path d="M8 21.5h8" />
      {/* nut — hexagon with hole */}
      <path d="M12 6.8 15.4 8.4v3.2L12 13.2 8.6 11.6V8.4Z" />
      <circle cx="12" cy="10" r="1.1" />
      {/* bolt — hex head with shaft dot */}
      <path d="M12 14.4 15.4 16v3.2L12 20.6 8.6 19.2V16Z" />
      <circle cx="12" cy="17.6" r="1.1" />
    </svg>
  ),
);
BoltSort.displayName = "BoltSort";
