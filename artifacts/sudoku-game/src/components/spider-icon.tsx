import { forwardRef, type SVGProps } from "react";

type SpiderIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a spider, matching the 24x24 stroke=currentColor
 * conventions used across the app.
 */
export const Spider = forwardRef<SVGSVGElement, SpiderIconProps>(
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
      <circle cx="12" cy="14" r="3.2" />
      <circle cx="12" cy="8.2" r="2" />
      <path d="M12 11.2v-1.4" />
      <path d="M9.5 13.5 4.8 11.2M8.6 15.8l-4.6 1.6M9.8 17.9l-2.9 3.4" />
      <path d="M14.5 13.5l4.7-2.3M15.4 15.8l4.6 1.6M14.2 17.9l2.9 3.4" />
      <path d="M10.4 16.8 8 21M13.6 16.8 16 21" />
    </svg>
  ),
);
Spider.displayName = "Spider";
