import { forwardRef, type SVGProps } from "react";

type ParkingLotIconProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * Lucide-style icon — a car leaving a parking bay through the exit gate.
 */
export const ParkingLot = forwardRef<SVGSVGElement, ParkingLotIconProps>(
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
      {/* parking bay outline */}
      <path d="M4 4v16" />
      <path d="M4 5h8" />
      <path d="M4 19h8" />
      {/* car body */}
      <rect x="6.5" y="8" width="7" height="8" rx="2" />
      <path d="M8.5 10h3" />
      {/* exit arrow on the right */}
      <path d="M14.5 12h6" />
      <path d="m18 9 3 3-3 3" />
    </svg>
  ),
);
ParkingLot.displayName = "ParkingLot";
