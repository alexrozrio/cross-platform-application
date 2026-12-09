import { ChevronLeft, ChevronRight } from "lucide-react";

const DAY = 86400000;

function shiftDate(date: string, days: number): string {
  return new Date(new Date(`${date}T00:00:00Z`).getTime() + days * DAY).toISOString().slice(0, 10);
}

export function ChallengeDateNav({ value, onChange }: { value: string; onChange: (date: string) => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const current = value || today;
  const atToday = current >= today;
  const btn = "grid h-8 w-8 place-items-center rounded-lg border border-input bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <span className="inline-flex items-center gap-1">
      <button type="button" aria-label="Previous day's challenge" title="Previous day" onClick={() => onChange(shiftDate(current, -1))} className={btn}>
        <ChevronLeft size={16} />
      </button>
      <button type="button" aria-label="Next day's challenge" title="Next day" onClick={() => onChange(shiftDate(current, 1))} disabled={atToday} className={btn}>
        <ChevronRight size={16} />
      </button>
    </span>
  );
}
