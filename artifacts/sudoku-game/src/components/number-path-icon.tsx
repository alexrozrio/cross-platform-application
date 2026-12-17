import { forwardRef, type SVGProps } from "react";

type NumberPathIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a connecting path winding through a numbered grid,
 * matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const NumberPath = forwardRef<SVGSVGElement, NumberPathIconProps>(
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
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M7 7.5h2M7.5 17h2" />
      <path d="M7 7.5v3.5a2 2 0 0 0 2 2h2a2 2 0 0 1 2 2v2h2.5" />
      <circle cx="15.5" cy="7" r="1.4" />
    </svg>
  ),
);
NumberPath.displayName = "NumberPath";
