import type { TrafficJamCar } from "@/lib/traffic-jam";

/**
 * Top-down car illustration shared across games. Art is drawn nose-right in a
 * len×1 cell box, then rotated/mirrored so the nose always points the car's
 * arrow direction (`dir` along its `orientation` axis).
 */
export function CarSprite({ car, hex }: { car: TrafficJamCar; hex: string }) {
  const h = car.orientation === "h";
  const W = car.length * 50;
  const viewBox = h ? `0 0 ${W} 50` : `0 0 50 ${W}`;
  const transform = h
    ? car.dir === 1 ? undefined : `translate(${W} 0) scale(-1 1)`
    : car.dir === 1 ? `translate(50 0) rotate(90)` : `translate(0 ${W}) rotate(-90)`;
  const cx = W / 2;
  return (
    <svg viewBox={viewBox} className="block h-full w-full" aria-hidden="true">
      <g transform={transform}>
        {/* Body */}
        <rect x="4" y="9" width={W - 8} height="32" rx="12" fill={hex} stroke="rgba(0,0,0,0.5)" strokeWidth="2" />
        <rect x="4" y="9" width={W - 8} height="10" rx="5" fill="#ffffff" opacity="0.18" />
        {/* Rear + windshield glass */}
        <rect x="12" y="16" width="11" height="18" rx="4" fill="#0b1220" opacity="0.72" />
        <rect x={W - 31} y="15" width="15" height="20" rx="5" fill="#0b1220" opacity="0.92" />
        {/* Direction arrow on the roof */}
        <polygon
          points={`${cx - 12},16 ${cx + 5},25 ${cx - 12},34 ${cx - 5},34 ${cx + 2},25 ${cx - 5},16`}
          fill="#ffffff"
          opacity="0.95"
          stroke="rgba(0,0,0,0.4)"
          strokeWidth="1.6"
        />
        {/* Headlights (front) + taillights (rear) */}
        <circle cx={W - 8} cy="16.5" r="2.8" fill="#fef08a" stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
        <circle cx={W - 8} cy="33.5" r="2.8" fill="#fef08a" stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
        <circle cx="8" cy="16.5" r="2.3" fill="#f87171" stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
        <circle cx="8" cy="33.5" r="2.3" fill="#f87171" stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
      </g>
    </svg>
  );
}
