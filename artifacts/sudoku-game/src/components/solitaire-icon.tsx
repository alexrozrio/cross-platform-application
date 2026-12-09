import { forwardRef, type SVGProps } from "react";

type SolitaireIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a playing card with a heart pip, matching the 24x24
 * stroke=currentColor conventions used across the app.
 */
export const Solitaire = forwardRef<SVGSVGElement, SolitaireIconProps>(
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
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <path d="M12 7c-1.2-1.4-2.6-2-4-2a2.8 2.8 0 0 0-2.8 2.8c0 1.9 1.3 3.4 3.1 4.9L12 16l3.7-3.3c1.8-1.5 3.1-3 3.1-4.9A2.8 2.8 0 0 0 16 5c-1.4 0-2.8.6-4 2Z" fill="currentColor" stroke="none" />
    </svg>
  ),
);
Solitaire.displayName = "Solitaire";
