import { forwardRef, type SVGProps } from "react";

type LightConnectIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style lightbulb icon — a bulb with filament and base rays,
 * matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const LightConnect = forwardRef<SVGSVGElement, LightConnectIconProps>(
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
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5A5.9 5.9 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
      <path d="M9 18h6" />
      <path d="M10 22h4" />
    </svg>
  ),
);
LightConnect.displayName = "LightConnect";
