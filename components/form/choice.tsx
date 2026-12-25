"use client";

import { useId } from "react";

/** A quiet row of words to choose from. One choice, or several with `multiple`. */
export function Choice<T extends string | number>({ label, options, value, onChange, multiple = false, ends, error }: {
  label: string;
  options: readonly { value: T; name: string }[];
  value: readonly T[];
  onChange: (value: T) => void;
  multiple?: boolean;
  /** Words for the first and the last option of a scale. */
  ends?: [string, string];
  error?: string;
}) {
  const name = useId();
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="text-caption text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap items-center gap-x-5">
        {ends && <span aria-hidden="true" className="text-caption text-muted-foreground">{ends[0]}</span>}
        {options.map((option, i) => {
          const end = ends && (i === 0 ? ends[0] : i === options.length - 1 ? ends[1] : undefined);
          return (
            <label key={option.value} className="group relative inline-flex min-h-touch min-w-6 cursor-pointer items-center justify-center text-body text-muted-foreground transition-colors duration-(--motion-fast) hover:text-foreground has-checked:text-foreground">
              <input
                type={multiple ? "checkbox" : "radio"}
                name={name}
                checked={value.includes(option.value)}
                onChange={() => onChange(option.value)}
                aria-label={end ? `${option.name}, ${end.toLowerCase()}` : undefined}
                className="absolute inset-0 cursor-pointer appearance-none rounded-sm"
              />
              {option.name}
              <span aria-hidden="true" className="absolute inset-x-0 bottom-2 h-px origin-left scale-x-0 bg-foreground transition-transform duration-(--motion-base) group-has-checked:scale-x-100 motion-reduce:transition-none" />
            </label>
          );
        })}
        {ends && <span aria-hidden="true" className="text-caption text-muted-foreground">{ends[1]}</span>}
      </div>
      {error && <p id={`${name}-error`} role="alert" className="text-caption">{error}</p>}
    </fieldset>
  );
}
