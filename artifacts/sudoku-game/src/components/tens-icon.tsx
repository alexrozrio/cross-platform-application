import { forwardRef, type SVGProps } from "react";

type TensIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a rounded tile showing the number 10, matching the
 * 24x24 stroke=currentColor conventions used across the app.
 */
export const Tens = forwardRef<SVGSVGElement, TensIconProps>(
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
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M8 8.5v7" />
      <path d="M13 8.5c1.2 0 2 .8 2 2v3c0 1.2-.8 2-2 2s-2-.8-2-2v-3c0-1.2.8-2 2-2Z" />
    </svg>
  ),
);
Tens.displayName = "Tens";
