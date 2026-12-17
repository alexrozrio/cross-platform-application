import { forwardRef, type SVGProps } from "react";

type TypingRushIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a keyboard with a lightning fast cursor, matching the
 * 24x24 stroke=currentColor conventions used across the app.
 */
export const TypingRush = forwardRef<SVGSVGElement, TypingRushIconProps>(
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
      <rect x="2" y="6" width="20" height="12" rx="3" />
      <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01" />
      <path d="M10 14h4" />
    </svg>
  ),
);
TypingRush.displayName = "TypingRush";
