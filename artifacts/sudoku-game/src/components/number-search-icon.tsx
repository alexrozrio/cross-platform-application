import { forwardRef, type SVGProps } from "react";

type NumberSearchIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a digit grid with a highlighted diagonal sequence,
 * matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const NumberSearch = forwardRef<SVGSVGElement, NumberSearchIconProps>(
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
      <path d="M9 3v18" />
      <path d="M15 3v18" />
      <path d="M3 9h18" />
      <path d="M3 15h18" />
      <path d="M6.6 6.6h1.8v4.8" />
      <path d="M11.4 11.4h3.2l-3.2 3.4h3.4" />
      <path d="M16.4 16.4h1.2v4.2" />
    </svg>
  ),
);
NumberSearch.displayName = "NumberSearch";
