import { forwardRef, type SVGProps } from "react";

type LiquidTubeIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a test tube with liquid, matching the 24x24
 * stroke=currentColor conventions used across the app.
 */
export const LiquidTube = forwardRef<SVGSVGElement, LiquidTubeIconProps>(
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
      <path d="M14.5 2v17.5a2.5 2.5 0 0 1-5 0V2" />
      <path d="M8.5 2h7" />
      <path d="M14.5 16.5a2.5 2.5 0 0 1-5 0" />
    </svg>
  ),
);
LiquidTube.displayName = "LiquidTube";
