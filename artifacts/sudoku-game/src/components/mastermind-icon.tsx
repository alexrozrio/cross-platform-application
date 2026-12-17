import { forwardRef, type SVGProps } from "react";

type MastermindIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a row of code pegs above a row of feedback dots,
 * matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const Mastermind = forwardRef<SVGSVGElement, MastermindIconProps>(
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
      <circle cx="5" cy="8" r="2.4" />
      <circle cx="12" cy="8" r="2.4" />
      <circle cx="19" cy="8" r="2.4" />
      <circle cx="6" cy="17" r="1.1" />
      <circle cx="10" cy="17" r="1.1" />
      <circle cx="15" cy="17" r="1.1" />
      <circle cx="19" cy="17" r="1.1" />
    </svg>
  ),
);
Mastermind.displayName = "Mastermind";
