interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
}: SegmentedControlProps<T>) {
  return (
    <div className="flex gap-1 rounded-lg bg-surface p-0.5">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`flex-1 rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-widest transition ${
            value === opt.value
              ? "bg-accent/15 text-accent"
              : "text-faint hover:text-muted"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
