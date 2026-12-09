import { forwardRef, type SVGProps } from "react";

type AptitudeIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a brain with a question mark, matching the
 * 24x24 stroke=currentColor conventions used across the app.
 */
export const Aptitude = forwardRef<SVGSVGElement, AptitudeIconProps>(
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
      <path d="M9.5 2a3.5 3.5 0 0 0-3.4 4.4A3.5 3.5 0 0 0 4 9.7c0 .6.2 1.1.5 1.6A3.5 3.5 0 0 0 8 17.5c.3 0 .6 0 .9-.1A3.5 3.5 0 0 0 12 21a3.5 3.5 0 0 0 3.1-3.6c.3.1.6.1.9.1a3.5 3.5 0 0 0 3.5-5.2c.3-.5.5-1 .5-1.6a3.5 3.5 0 0 0-2.1-3.3A3.5 3.5 0 0 0 14.5 2c-.4 0-.8.1-1.2.2A3.5 3.5 0 0 0 12 2a3.5 3.5 0 0 0-1.3.2c-.4-.1-.8-.2-1.2-.2Z" />
      <path d="M9.5 9.5h.01M14.5 9.5h.01" />
      <path d="M10 13.5c.6.6 1.3 1 2 1s1.4-.4 2-1" />
    </svg>
  ),
);
Aptitude.displayName = "Aptitude";
