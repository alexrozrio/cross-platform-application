import { forwardRef, type SVGProps } from "react";

type ColorBallsIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a compact cluster of coloured balls in a 2x2 grid,
 * matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const ColorBalls = forwardRef<SVGSVGElement, ColorBallsIconProps>(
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
      <circle cx="7" cy="7" r="3" />
      <circle cx="17" cy="7" r="3" />
      <circle cx="7" cy="17" r="3" />
      <circle cx="17" cy="17" r="3" />
    </svg>
  ),
);
ColorBalls.displayName = "ColorBalls";
