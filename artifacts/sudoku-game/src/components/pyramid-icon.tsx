import { forwardRef, type SVGProps } from "react";

type PyramidIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a card pyramid, matching the 24x24
 * stroke=currentColor conventions used across the app.
 */
export const Pyramid = forwardRef<SVGSVGElement, PyramidIconProps>(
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
      {/* Pyramid: apex + two rows */}
      <path d="M12 4l-3 4h6z" />
      <path d="M7 10l-3 4h12l-3-4z" opacity="0.55" />
      {/* Stock card peeking from behind */}
      <rect x="15" y="13" width="6" height="8" rx="1" />
      <path d="M18 15.5h.01M18 18h.01" />
    </svg>
  ),
);
Pyramid.displayName = "Pyramid";
