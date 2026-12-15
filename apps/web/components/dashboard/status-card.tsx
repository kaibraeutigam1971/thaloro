type StatusCardProps = {
    title: string;
    message: string;
    details?: string;
  };
  
  export function StatusCard({
    title,
    message,
    details,
  }: StatusCardProps) {
    return (
      <div className="rounded-xl border border-[#E2E8E6] bg-white p-4">
        <h2 className="text-lg font-semibold text-[#9B3A3A]">
          {title}
        </h2>
  
        <p className="mt-2 text-[#1C2B2A]">
          {message}
        </p>
  
        {details && (
          <p className="mt-1 text-sm text-[#5E706E]">
            {details}
          </p>
        )}
      </div>
    );
  }