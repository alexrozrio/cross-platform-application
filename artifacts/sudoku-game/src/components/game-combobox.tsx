import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";

export interface GameComboboxOption {
  value: string;
  label: string;
  /** Extra text shown on the right (e.g. alert count) and matched by search. */
  hint?: string;
  /** Icon element shown before the label. */
  icon?: React.ReactNode;
  /** Optional group heading — consecutive options sharing a group render under one heading. */
  group?: string;
}

interface GameComboboxProps {
  value: string;
  onChange: (value: string) => void;
  options: GameComboboxOption[];
  placeholder?: string;
  triggerClassName?: string;
  contentClassName?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

/** Searchable game picker — a compact dropdown with type-to-filter, for lists too long for a plain select. */
export function GameCombobox({ value, onChange, options, placeholder = "Select game", triggerClassName, contentClassName, ariaLabel, disabled }: GameComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const selected = options.find((option) => option.value === value);
  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          disabled={disabled}
          className={cn(
            "flex h-9 w-full items-center justify-between gap-2 whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
            triggerClassName,
          )}
        >
          <span className="flex min-w-0 items-center gap-2 text-left">
            {selected?.icon}
            <span className="truncate">{selected?.label ?? placeholder}</span>
            {selected?.hint && <span className="shrink-0 text-xs text-muted-foreground">{selected.hint}</span>}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className={cn("w-[var(--radix-popover-trigger-width)] min-w-[220px] p-0", contentClassName)}>
        <Command>
          <CommandInput placeholder="Search games…" />
          <CommandList className="game-combobox-options">
            <CommandEmpty>No games found.</CommandEmpty>
            {(() => {
              const groups: { heading?: string; items: typeof options }[] = [];
              for (const option of options) {
                const last = groups[groups.length - 1];
                if (last && last.heading === option.group) last.items.push(option);
                else groups.push({ heading: option.group, items: [option] });
              }
              const renderItem = (option: (typeof options)[number]) => (
                <CommandItem
                  key={option.value}
                  value={option.label}
                  keywords={[option.value, option.hint ?? ""]}
                  onSelect={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                >
                  {option.icon}
                  <span className="flex-1 truncate">{option.label}</span>
                  {option.hint && <span className="shrink-0 text-xs text-muted-foreground">{option.hint}</span>}
                  {option.value === value && <Check className="h-4 w-4 shrink-0" />}
                </CommandItem>
              );
              return groups.map((group, index) =>
                group.heading ? (
                  <CommandGroup key={`${group.heading}-${index}`} heading={group.heading}>
                    {group.items.map(renderItem)}
                  </CommandGroup>
                ) : (
                  <React.Fragment key={`ungrouped-${index}`}>{group.items.map(renderItem)}</React.Fragment>
                ),
              );
            })()}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
