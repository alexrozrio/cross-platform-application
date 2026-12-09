import { forwardRef, type SVGProps } from "react";

type AnimalEscapeIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a paw print with an escape arrow, matching the
 * 24x24 stroke=currentColor conventions used across the app.
 */
export const AnimalEscape = forwardRef<SVGSVGElement, AnimalEscapeIconProps>(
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
      {/* paw pad */}
      <path d="M12 13.5c-2.8 0-5 2-5 4.2 0 1.4 1 2.3 2.2 2.3.9 0 1.5-.4 2.8-.4s1.9.4 2.8.4c1.2 0 2.2-.9 2.2-2.3 0-2.2-2.2-4.2-5-4.2Z" />
      {/* toes */}
      <circle cx="6.2" cy="10.5" r="1.7" />
      <circle cx="9.4" cy="7.8" r="1.7" />
      <circle cx="14.6" cy="7.8" r="1.7" />
      <circle cx="17.8" cy="10.5" r="1.7" />
      {/* escape arrow leaving the top right */}
      <path d="M19.5 1.5 14 7l-2.5-2.5" />
      <path d="M14 7h4.5" opacity="0.6" />
    </svg>
  ),
);
AnimalEscape.displayName = "AnimalEscape";
