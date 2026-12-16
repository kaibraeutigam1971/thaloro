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
      <div className="overflow-hidden rounded-xl border border-[#E2E8E6] bg-white">
        <div className="flex">
          <div className="w-1 bg-[#9B3A3A]" />
  
          <div className="p-4">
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
        </div>
      </div>
    );
  }