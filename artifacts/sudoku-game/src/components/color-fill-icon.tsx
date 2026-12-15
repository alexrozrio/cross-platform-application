import { forwardRef, type SVGProps } from "react";

type ColorFillIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a paint bucket pouring into a 2x2 grid patch,
 * matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const ColorFill = forwardRef<SVGSVGElement, ColorFillIconProps>(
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
      <path d="M19 11V6a2 2 0 0 0-2-2H4" />
      <path d="M13 3v4" />
      <path d="M9 3v4" />
      <path d="M7 15h8l-1.5 6h-5L7 15z" />
      <path d="M10.5 11.5c1.5-1.5 2-3 1.5-4.5" />
    </svg>
  ),
);
ColorFill.displayName = "ColorFill";
