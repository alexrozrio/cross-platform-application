import { forwardRef, type SVGProps } from "react";

type NumberSumsIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a small grid of numbers with a sum column/row badge,
 * matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const NumberSums = forwardRef<SVGSVGElement, NumberSumsIconProps>(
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
      <path d="M3 9.5h13M3 16h13M9.5 3v13" />
      <path d="M19.5 13.5v7M16 17h7" />
    </svg>
  ),
);
NumberSums.displayName = "NumberSums";
