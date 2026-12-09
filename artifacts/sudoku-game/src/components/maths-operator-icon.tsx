import { forwardRef, type SVGProps } from "react";

type MathsOperatorIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — an equation with a missing operator, matching the
 * 24x24 stroke=currentColor conventions used across the app.
 */
export const MathsOperator = forwardRef<SVGSVGElement, MathsOperatorIconProps>(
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
      <path d="M4 5h4M10 5h4M18 5h2" />
      <path d="M6 9.5h.01M18 9.5h.01" />
      <path d="M4 14h16" />
      <path d="M9 18.5h6" />
    </svg>
  ),
);
MathsOperator.displayName = "MathsOperator";
