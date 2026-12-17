import { forwardRef, type SVGProps } from "react";

type ColorConnectIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — two colored dots linked by a winding path through a
 * grid, matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const ColorConnect = forwardRef<SVGSVGElement, ColorConnectIconProps>(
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
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M7 7h4a3 3 0 0 1 3 3v4a3 3 0 0 0 3 3h0" />
      <circle cx="7" cy="7" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="17" cy="17" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  ),
);
ColorConnect.displayName = "ColorConnect";
