type MetricCardProps = {
    label: string;
    value: string;
    subtitle: string;
    color?: string;
  };
  
  export function MetricCard({
    label,
    value,
    subtitle,
    color = "#1C2B2A",
  }: MetricCardProps) {
    return (
      <div className="rounded-xl border border-[#E2E8E6] bg-white p-3">
        <p className="text-sm text-[#5E706E]">
          {label}
        </p>
  
        <p
          className="mt-1 text-3xl font-semibold"
          style={{ color }}
        >
          {value}
        </p>
  
        <p
          className="mt-2 text-xs"
          style={{ color }}
        >
          {subtitle}
        </p>
      </div>
    );
  }