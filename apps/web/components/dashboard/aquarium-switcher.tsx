export {};

type AquariumChipProps = {
    name: string;
    color: string;
    active?: boolean;
  };
  
  function AquariumChip({
    name,
    color,
    active = false,
  }: AquariumChipProps) {
    return (
      <button
        className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm ${
          active
            ? "bg-[#0F6E6B] text-white"
            : "border border-[#E2E8E6] bg-white text-[#1C2B2A]"
        }`}
      >
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: color }}
        />
        {name}
      </button>
    );
  }
  
  export function AquariumSwitcher() {
    return (
      <div className="mt-4 flex gap-2 overflow-x-auto">
        <AquariumChip
          name="Wohnzimmer"
          color="#9B3A3A"
          active
        />
  
        <AquariumChip
          name="Riff"
          color="#8A5A00"
        />
  
        <AquariumChip
          name="Garnelen"
          color="#2E6B4E"
        />
      </div>
    );
  }