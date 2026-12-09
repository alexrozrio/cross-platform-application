import { forwardRef, type SVGProps } from "react";

type FindNumberIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a small grid of scattered numbers with an ascending
 * order arrow, matching the 24x24 stroke=currentColor conventions used
 * across the app.
 */
export const FindNumber = forwardRef<SVGSVGElement, FindNumberIconProps>(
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
      <rect x="3" y="3" width="13" height="13" rx="2" />
      <path d="M3 7.5h13M3 12h13M3 16.5h13M7.5 3v13M12 3v13" />
      <circle cx="18.5" cy="17.5" r="4" />
      <path d="M16.8 17.5l1.2 1.2 2.2-2.4" />
    </svg>
  ),
);
FindNumber.displayName = "FindNumber";
