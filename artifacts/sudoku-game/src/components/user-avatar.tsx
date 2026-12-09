// Simple avatar: image when available, otherwise an initial badge.
export function Avatar({
  src,
  name,
  size = 8,
}: {
  src: string | null;
  name: string;
  size?: number;
}) {
  const s = `w-${size} h-${size}`;
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${s} rounded-full object-cover ring-2 ring-border shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${s} rounded-full bg-primary/10 flex items-center justify-center shrink-0 ring-2 ring-border`}
    >
      <span className="text-primary font-bold text-xs">
        {name.charAt(0).toUpperCase()}
      </span>
    </div>
  );
}
