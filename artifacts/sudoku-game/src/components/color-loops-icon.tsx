import { forwardRef, type SVGProps } from "react";

type ColorLoopsIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — two dots joined by a winding path, matching the
 * 24x24 stroke=currentColor conventions used across the app.
 */
export const ColorLoops = forwardRef<SVGSVGElement, ColorLoopsIconProps>(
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
      <circle cx="5.5" cy="5.5" r="2.5" />
      <circle cx="18.5" cy="18.5" r="2.5" />
      <path d="M8 5.5c5.5 0 1.5 13 9.5 13" />
    </svg>
  ),
);
ColorLoops.displayName = "ColorLoops";
