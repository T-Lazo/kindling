"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { MOODS, RUNTIMES, SERVICES, type Filters } from "@/lib/catalogue";
import { cn } from "@/lib/cn";
import { SelectField } from "../ui/select-field";

const ANY = "anything";

/** The three questions that matter: what mood, which service, how long. */
export function NightFilters({
  filters,
  onChange,
  compact,
}: {
  filters: Filters;
  onChange: (filters: Filters) => void;
  /** Swaps the mood list for a dropdown. */
  compact?: boolean;
}) {
  const change = (next: Partial<Filters>) => onChange({ ...filters, ...next });
  return (
    <div className="space-y-5">
      {!compact && (
        <RadioGroup
          aria-label="Mood"
          value={filters.mood ?? ANY}
          onValueChange={(mood) => change({ mood: mood === ANY ? undefined : String(mood) })}
          className="-mx-3 grid gap-0.5"
        >
          {[{ id: ANY, name: "Anything goes", hint: "" }, ...MOODS].map((mood) => (
            <Radio.Root
              key={mood.id}
              value={mood.id}
              className={cn(
                "flex h-9 cursor-pointer items-center justify-between gap-3 rounded-control px-3 text-left transition-colors duration-150",
                "text-linen hover:bg-moss/70 hover:text-cream data-[checked]:bg-moss data-[checked]:text-cream",
              )}
            >
              <span className="flex items-center gap-2.5">
                <Radio.Indicator
                  keepMounted
                  className="size-1.5 rounded-full bg-fern transition-colors duration-150 data-[checked]:bg-ember"
                />
                {mood.name}
              </span>
              <span className="text-[13px] text-ash">{mood.hint}</span>
            </Radio.Root>
          ))}
        </RadioGroup>
      )}
      <div className="grid gap-2">
        {compact && (
          <SelectField
            label="Mood"
            any="Anything goes"
            value={filters.mood}
            options={MOODS}
            onChange={(mood) => change({ mood })}
          />
        )}
        <SelectField
          label="Streaming on"
          any="All films, streaming or not"
          value={filters.service}
          options={SERVICES.map((s) => ({ id: s.id, name: `${s.name} in Ireland` }))}
          onChange={(service) => change({ service })}
        />
        <SelectField
          label="How long have you got"
          any="Any length"
          value={filters.runtime}
          options={RUNTIMES}
          onChange={(runtime) => change({ runtime })}
        />
      </div>
    </div>
  );
}
