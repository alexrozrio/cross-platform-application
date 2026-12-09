import { forwardRef, type SVGProps } from "react";

type PipeConnectIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style pipe icon — an elbow pipe with open ends, matching the
 * 24x24 stroke=currentColor conventions used across the app.
 */
export const PipeConnect = forwardRef<SVGSVGElement, PipeConnectIconProps>(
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
      <path d="M8 20.5V10a3 3 0 0 1 3-3h7" />
      <path d="M8 20.5H4M18 7h3.5" />
    </svg>
  ),
);
PipeConnect.displayName = "PipeConnect";
