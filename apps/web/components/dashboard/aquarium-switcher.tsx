"use client";

import { useCallback, useEffect, useState } from "react";

type Aquarium = {
  id: string;
  name: string;
  type: string;
  volume: number;
  started: string;
};

const AQUARIUMS_KEY = "thaloro-aquariums-v1";
const SELECTED_KEY = "thaloro-selected-aquarium-v1";
const INITIAL: Aquarium[] = [
  { id: "wohnzimmer", name: "Wohnzimmer", type: "Süßwasser", volume: 55, started: "2026-11-07" },
];
const COLORS = ["#9B3A3A", "#8A5A00", "#2E6B4E", "#4169A1", "#8055A0"];

type AquariumChipProps = {
  name: string;
  color: string;
  active?: boolean;
  onClick: () => void;
};

function AquariumChip({ name, color, active = false, onClick }: AquariumChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm ${
        active
          ? "bg-[#0F6E6B] text-white"
          : "border border-[#E2E8E6] bg-white text-[#1C2B2A]"
      }`}
    >
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
      {name}
    </button>
  );
}

export function AquariumSwitcher() {
  const [aquariums, setAquariums] = useState<Aquarium[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const refresh = useCallback(() => {
    try {
      const saved = localStorage.getItem(AQUARIUMS_KEY);
      const parsed: unknown = saved === null ? INITIAL : JSON.parse(saved);
      const items: Aquarium[] = Array.isArray(parsed)
        ? parsed.filter((item): item is Aquarium =>
            Boolean(item && typeof item === "object" &&
              typeof item.id === "string" && typeof item.name === "string" &&
              typeof item.type === "string" && typeof item.volume === "number" &&
              typeof item.started === "string"))
        : INITIAL;
      setAquariums(items);
      const previous = localStorage.getItem(SELECTED_KEY);
      const next = items.some(item => item.id === previous) ? previous : (items[0]?.id ?? null);
      setSelectedId(next);
      if (next) localStorage.setItem(SELECTED_KEY, next);
      else localStorage.removeItem(SELECTED_KEY);
    } catch {
      setAquariums(INITIAL);
      setSelectedId(INITIAL[0].id);
    }
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    const onVisibility = () => { if (!document.hidden) refresh(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  function selectAquarium(id: string) {
    setSelectedId(id);
    try { localStorage.setItem(SELECTED_KEY, id); } catch { /* Auswahl bleibt in dieser Sitzung aktiv. */ }
    window.dispatchEvent(new CustomEvent("thaloro:aquarium-selected", { detail: { id } }));
  }

  return (
    <div className="mt-4 flex gap-2 overflow-x-auto" aria-label="Aquarium auswählen">
      {aquariums.map((item, index) => (
        <AquariumChip
          key={item.id}
          name={item.name}
          color={COLORS[index % COLORS.length]}
          active={item.id === selectedId}
          onClick={() => selectAquarium(item.id)}
        />
      ))}
    </div>
  );
}
