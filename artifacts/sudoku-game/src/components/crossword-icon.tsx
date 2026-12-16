import { forwardRef, type SVGProps } from "react";

type CrosswordIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — crossword grid with blacked-out squares and a letter
 * cell, matching the 24x24 stroke=currentColor conventions used across the app.
 */
export const Crossword = forwardRef<SVGSVGElement, CrosswordIconProps>(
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
      <path d="M9 9h6v6H9z" fill="currentColor" stroke="none" />
      <path d="M3 3h6v6H3z" fill="currentColor" stroke="none" />
      <path d="M15 15h6v6h-6z" fill="currentColor" stroke="none" />
    </svg>
  ),
);
Crossword.displayName = "Crossword";
