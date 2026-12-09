import React from "react";

// Simple geometric animal faces for Animal Escape pieces.
// Each renders in a 48x48 viewBox; colors are self-contained.

function Face({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
      {children}
    </svg>
  );
}

const EYE = "#1f2937";

function Eyes({ y = 20, dx = 8, r = 2.6 }: { y?: number; dx?: number; r?: number }) {
  return (
    <>
      <circle cx={24 - dx} cy={y} r={r} fill={EYE} />
      <circle cx={24 + dx} cy={y} r={r} fill={EYE} />
      <circle cx={24 - dx + 0.8} cy={y - 0.8} r={0.9} fill="#fff" />
      <circle cx={24 + dx + 0.8} cy={y - 0.8} r={0.9} fill="#fff" />
    </>
  );
}

function Nose({ y = 27, w = 4 }: { y?: number; w?: number }) {
  return <ellipse cx="24" cy={y} rx={w / 2} ry={2.4} fill={EYE} />;
}

const FACES: Record<string, () => React.ReactNode> = {
  fox: () => (
    <Face>
      <path d="M10 18 L6 4 L20 12 Z" fill="#f97316" />
      <path d="M38 18 L42 4 L28 12 Z" fill="#f97316" />
      <path d="M11 15 L9 7 L17 12 Z" fill="#fdba74" />
      <path d="M37 15 L39 7 L31 12 Z" fill="#fdba74" />
      <circle cx="24" cy="26" r="17" fill="#f97316" />
      <path d="M14 30 Q24 40 34 30 Q34 36 24 38 Q14 36 14 30 Z" fill="#fff7ed" />
      <Eyes y={22} />
      <Nose y={30} w={5} />
    </Face>
  ),
  bear: () => (
    <Face>
      <circle cx="12" cy="10" r="6" fill="#92400e" />
      <circle cx="36" cy="10" r="6" fill="#92400e" />
      <circle cx="12" cy="10" r="3" fill="#d6a05c" />
      <circle cx="36" cy="10" r="3" fill="#d6a05c" />
      <circle cx="24" cy="27" r="17" fill="#b45309" />
      <ellipse cx="24" cy="33" rx="8" ry="6" fill="#fde8cd" />
      <Eyes y={22} />
      <Nose y={31} w={6} />
    </Face>
  ),
  panda: () => (
    <Face>
      <circle cx="11" cy="10" r="6" fill="#111827" />
      <circle cx="37" cy="10" r="6" fill="#111827" />
      <circle cx="24" cy="27" r="17" fill="#f9fafb" stroke="#e5e7eb" strokeWidth="1" />
      <ellipse cx="17" cy="24" rx="4.5" ry="5.5" fill="#111827" transform="rotate(-15 17 24)" />
      <ellipse cx="31" cy="24" rx="4.5" ry="5.5" fill="#111827" transform="rotate(15 31 24)" />
      <circle cx="17" cy="24" r="1.8" fill="#fff" />
      <circle cx="31" cy="24" r="1.8" fill="#fff" />
      <ellipse cx="24" cy="32" rx="4" ry="3" fill="#111827" />
    </Face>
  ),
  frog: () => (
    <Face>
      <circle cx="14" cy="12" r="7" fill="#22c55e" />
      <circle cx="34" cy="12" r="7" fill="#22c55e" />
      <circle cx="14" cy="12" r="4.5" fill="#fff" />
      <circle cx="34" cy="12" r="4.5" fill="#fff" />
      <circle cx="14" cy="12.5" r="2.4" fill={EYE} />
      <circle cx="34" cy="12.5" r="2.4" fill={EYE} />
      <ellipse cx="24" cy="30" rx="16" ry="13" fill="#22c55e" />
      <path d="M16 32 Q24 38 32 32" stroke="#14532d" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="19" cy="30" r="1.4" fill="#fff" opacity="0.7" />
      <circle cx="29" cy="30" r="1.4" fill="#fff" opacity="0.7" />
    </Face>
  ),
  rabbit: () => (
    <Face>
      <ellipse cx="16" cy="8" rx="4" ry="10" fill="#e5e7eb" transform="rotate(-8 16 8)" />
      <ellipse cx="32" cy="8" rx="4" ry="10" fill="#e5e7eb" transform="rotate(8 32 8)" />
      <ellipse cx="16" cy="9" rx="2" ry="7" fill="#fbcfe8" transform="rotate(-8 16 9)" />
      <ellipse cx="32" cy="9" rx="2" ry="7" fill="#fbcfe8" transform="rotate(8 32 9)" />
      <circle cx="24" cy="29" r="15" fill="#f3f4f6" />
      <Eyes y={27} dx={7} />
      <path d="M22 33 h4 l-2 3 z" fill="#f472b6" />
      <path d="M10 32 Q14 36 18 33 M30 33 Q34 36 38 32" stroke="#d1d5db" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </Face>
  ),
  owl: () => (
    <Face>
      <path d="M10 12 L8 4 L18 9 Z" fill="#78350f" />
      <path d="M38 12 L40 4 L30 9 Z" fill="#78350f" />
      <ellipse cx="24" cy="27" rx="16" ry="17" fill="#92400e" />
      <circle cx="17" cy="24" r="6" fill="#fef3c7" />
      <circle cx="31" cy="24" r="6" fill="#fef3c7" />
      <circle cx="17" cy="24" r="2.8" fill={EYE} />
      <circle cx="31" cy="24" r="2.8" fill={EYE} />
      <path d="M21 31 L24 34 L27 31 Z" fill="#f59e0b" />
      <path d="M12 38 Q16 41 20 39 M28 39 Q32 41 36 38" stroke="#451a03" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </Face>
  ),
  cat: () => (
    <Face>
      <path d="M11 16 L8 4 L20 11 Z" fill="#6b7280" />
      <path d="M37 16 L40 4 L28 11 Z" fill="#6b7280" />
      <path d="M12 14 L10 7 L17 11 Z" fill="#f9a8d4" />
      <path d="M36 14 L38 7 L31 11 Z" fill="#f9a8d4" />
      <circle cx="24" cy="27" r="16" fill="#9ca3af" />
      <Eyes y={23} />
      <path d="M22 30 h4 l-2 3 z" fill="#f472b6" />
      <path d="M8 28 h8 M8 31 l8 -1 M40 28 h-8 M40 31 l-8 -1" stroke="#e5e7eb" strokeWidth="1.2" strokeLinecap="round" />
    </Face>
  ),
  dog: () => (
    <Face>
      <ellipse cx="9" cy="22" rx="5" ry="10" fill="#92400e" transform="rotate(15 9 22)" />
      <ellipse cx="39" cy="22" rx="5" ry="10" fill="#92400e" transform="rotate(-15 39 22)" />
      <circle cx="24" cy="27" r="16" fill="#d97706" />
      <ellipse cx="20" cy="12" rx="4" ry="3" fill="#92400e" opacity="0.6" />
      <Eyes y={23} />
      <ellipse cx="24" cy="31" rx="6" ry="5" fill="#fef3c7" />
      <Nose y={29} w={6} />
      <path d="M21 35 Q24 37 27 35" stroke="#451a03" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </Face>
  ),
  lion: () => (
    <Face>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const x1 = 24 + Math.cos(a) * 21, y1 = 24 + Math.sin(a) * 21;
        const x2 = 24 + Math.cos(a) * 25, y2 = 24 + Math.sin(a) * 25;
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#b45309" strokeWidth="4" strokeLinecap="round" />;
      })}
      <circle cx="24" cy="24" r="19" fill="#b45309" />
      <circle cx="24" cy="25" r="15" fill="#fbbf24" />
      <Eyes y={22} dx={6} />
      <Nose y={29} w={5} />
    </Face>
  ),
  penguin: () => (
    <Face>
      <ellipse cx="24" cy="26" rx="16" ry="18" fill="#1f2937" />
      <ellipse cx="24" cy="31" rx="10" ry="9" fill="#f9fafb" />
      <circle cx="17" cy="23" r="4" fill="#f9fafb" />
      <circle cx="31" cy="23" r="4" fill="#f9fafb" />
      <circle cx="17" cy="23" r="2" fill={EYE} />
      <circle cx="31" cy="23" r="2" fill={EYE} />
      <path d="M22 29 L24 31 L26 29 Z" fill="#f59e0b" />
    </Face>
  ),
  koala: () => (
    <Face>
      <circle cx="10" cy="12" r="8" fill="#9ca3af" />
      <circle cx="38" cy="12" r="8" fill="#9ca3af" />
      <circle cx="10" cy="12" r="4" fill="#e5e7eb" />
      <circle cx="38" cy="12" r="4" fill="#e5e7eb" />
      <circle cx="24" cy="27" r="16" fill="#9ca3af" />
      <Eyes y={23} dx={7} r={2.2} />
      <ellipse cx="24" cy="30" rx="4.5" ry="3.4" fill="#374151" />
      <path d="M19 36 Q24 39 29 36" stroke="#4b5563" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </Face>
  ),
  tiger: () => (
    <Face>
      <circle cx="24" cy="27" r="16" fill="#f97316" />
      <path d="M12 12 L10 4 L18 9 M36 12 L38 4 L30 9" stroke="#f97316" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M18 14 v6 M24 12 v7 M30 14 v6" stroke="#111827" strokeWidth="2" strokeLinecap="round" />
      <path d="M13 24 h5 M13 29 l5 -1 M35 24 h-5 M35 29 l-5 -1" stroke="#111827" strokeWidth="2" strokeLinecap="round" />
      <Eyes y={23} />
      <ellipse cx="24" cy="32" rx="6" ry="5" fill="#fff7ed" />
      <Nose y={30} w={5} />
      <path d="M21 35 Q24 38 27 35" stroke="#7c2d12" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </Face>
  ),
  monkey: () => (
    <Face>
      <circle cx="10" cy="16" r="5" fill="#78350f" />
      <circle cx="38" cy="16" r="5" fill="#78350f" />
      <circle cx="10" cy="16" r="2.5" fill="#d6a05c" />
      <circle cx="38" cy="16" r="2.5" fill="#d6a05c" />
      <circle cx="24" cy="27" r="16" fill="#92400e" />
      <ellipse cx="24" cy="29" rx="10" ry="9" fill="#fde8cd" />
      <Eyes y={23} dx={5} />
      <ellipse cx="24" cy="32" rx="3.4" ry="2.6" fill="#78350f" />
      <path d="M20 36 Q24 39 28 36" stroke="#78350f" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </Face>
  ),
  hedgehog: () => (
    <Face>
      <circle cx="24" cy="27" r="15" fill="#92400e" />
      {Array.from({ length: 10 }, (_, i) => {
        const a = Math.PI + (i / 9) * Math.PI;
        const x = 24 + Math.cos(a) * 15, y = 27 + Math.sin(a) * 15;
        return <line key={i} x1={x} y1={y} x2={24 + Math.cos(a) * 20} y2={27 + Math.sin(a) * 20} stroke="#451a03" strokeWidth="2.4" strokeLinecap="round" />;
      })}
      <circle cx="18" cy="28" r="2.4" fill={EYE} />
      <circle cx="30" cy="28" r="2.4" fill={EYE} />
      <ellipse cx="24" cy="33" rx="5" ry="4" fill="#fef3c7" />
      <Nose y={32} w={4} />
    </Face>
  ),
  deer: () => (
    <Face>
      <circle cx="13" cy="9" r="3" fill="#92400e" />
      <circle cx="35" cy="9" r="3" fill="#92400e" />
      <path d="M13 9 Q10 2 6 3 M13 9 Q12 3 15 1 M35 9 Q38 2 42 3 M35 9 Q36 3 33 1" stroke="#92400e" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="28" r="16" fill="#d6a05c" />
      <ellipse cx="24" cy="33" rx="7" ry="5" fill="#fef3c7" />
      <Eyes y={24} />
      <Nose y={32} w={4.5} />
      <circle cx="20" cy="36" r="1.2" fill="#92400e" />
      <circle cx="28" cy="36" r="1.2" fill="#92400e" />
    </Face>
  ),
  raccoon: () => (
    <Face>
      <path d="M10 14 L8 5 L18 10 Z" fill="#4b5563" />
      <path d="M38 14 L40 5 L30 10 Z" fill="#4b5563" />
      <circle cx="24" cy="27" r="16" fill="#6b7280" />
      <path d="M12 24 Q14 18 20 20 Q18 26 16 28 Q13 28 12 24 Z" fill="#374151" />
      <path d="M36 24 Q34 18 28 20 Q30 26 32 28 Q35 28 36 24 Z" fill="#374151" />
      <path d="M13 25 Q15 21 19 22 M35 25 Q33 21 29 22" stroke="#111827" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <Eyes y={24} dx={6} />
      <ellipse cx="24" cy="32" rx="6" ry="4.5" fill="#e5e7eb" />
      <Nose y={30} w={4.5} />
    </Face>
  ),
};

export const ANIMAL_FACE_IDS = Object.keys(FACES);

export function AnimalFace({ animal, className }: { animal: number; className?: string }) {
  const id = ANIMAL_FACE_IDS[animal % ANIMAL_FACE_IDS.length];
  const FaceSvg = FACES[id];
  return <span className={className}>{FaceSvg()}</span>;
}
