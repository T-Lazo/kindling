"use client";

import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

type Value = string | number;

/** A dropdown with an "any" option first. Turns ember-edged once something is picked. */
export function SelectField<T extends Value>({
  label,
  any,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  any?: string;
  value: T | undefined;
  options: readonly { id: T; name: string }[];
  onChange: (value: T | undefined) => void;
  className?: string;
}) {
  const items = [
    ...(any ? [{ value: null, label: any }] : []),
    ...options.map((o) => ({ value: o.id as T | null, label: o.name })),
  ];
  return (
    <Select.Root<T | null> items={items} value={value ?? null} onValueChange={(next) => onChange(next ?? undefined)}>
      <Select.Trigger
        aria-label={label}
        className={cn(
          "flex h-10 items-center justify-between gap-2 rounded-control border border-line bg-moss pr-2.5 pl-3 text-left",
          "transition-colors duration-150 hover:bg-fern data-[popup-open]:bg-fern",
          value !== undefined && any && "border-ember/60",
          className,
        )}
      >
        <span className="truncate">
          <Select.Value />
        </span>
        <Select.Icon>
          <ChevronDown size={16} strokeWidth={1.5} className="text-ash" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner sideOffset={6} alignItemWithTrigger={false} className="z-50">
          <Select.Popup
            className={cn(
              "max-h-[min(var(--available-height),380px)] min-w-[var(--anchor-width)] overflow-y-auto rounded-card border border-line bg-moss p-1 shadow-lifted outline-none",
              "origin-[var(--transform-origin)] transition-[opacity,transform] duration-150 ease-settle",
              "data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0",
            )}
          >
            {items.map((item) => (
              <Select.Item
                key={String(item.value)}
                value={item.value}
                className="flex h-9 cursor-pointer items-center gap-2 rounded-[9px] pr-4 pl-2 outline-none select-none data-[highlighted]:bg-fern"
              >
                <span className="flex w-4 justify-center">
                  <Select.ItemIndicator>
                    <Check size={16} strokeWidth={2} className="text-ember" />
                  </Select.ItemIndicator>
                </span>
                <Select.ItemText>{item.label}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
