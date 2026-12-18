import { ChevronDown } from "lucide-react";

interface FilterSelectProps {
  label: string;
  allLabel: string;
  value: string;
  options: readonly { title: string; value: string }[];
  onChange: (_value: string) => void;
}

export const FilterSelect = ({
  label,
  allLabel,
  value,
  options,
  onChange,
}: FilterSelectProps) => (
  <label className="relative block flex-1">
    <span className="text-12 font-medium text-muted-foreground">{label}</span>
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="block h-10 w-full appearance-none border-b border-input bg-transparent pr-8 text-16 text-foreground"
    >
      <option value="">{allLabel}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.title}
        </option>
      ))}
    </select>
    <ChevronDown
      className="pointer-events-none absolute right-0 bottom-3 size-4 text-muted-foreground"
      aria-hidden
    />
  </label>
);
