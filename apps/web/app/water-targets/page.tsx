"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Aquarium = { id: string; name: string };
type Parameter = "temperature" | "nitrate" | "ph" | "kh" | "gh" | "nitrite" | "phosphate" | "ammonium" | "iron" | "potassium";
type Bounds = { criticalLow: string; targetLow: string; targetHigh: string; criticalHigh: string };
type TargetSet = Record<Parameter, Bounds>;
type SavedTargetSet = Record<Parameter, { criticalLow: number; targetLow: number; targetHigh: number; criticalHigh: number }>;
const AQUARIUMS_KEY = "thaloro-aquariums-v1";
const SELECTED_KEY = "thaloro-selected-aquarium-v1";
const TARGETS_KEY = "thaloro-water-targets-v1";
const PARAMETERS: { key: Parameter; label: string; unit: string; max: number }[] = [
  { key: "temperature", label: "Temperatur", unit: "°C", max: 50 },
  { key: "nitrate", label: "Nitrat (NO₃)", unit: "mg/l", max: 500 },
  { key: "ph", label: "pH-Wert", unit: "", max: 14 },
  { key: "kh", label: "Karbonathärte (KH)", unit: "°dKH", max: 100 },
  { key: "gh", label: "Gesamthärte (GH)", unit: "°dGH", max: 100 },
  { key: "nitrite", label: "Nitrit (NO₂)", unit: "mg/l", max: 100 },
  { key: "phosphate", label: "Phosphat (PO₄)", unit: "mg/l", max: 100 },
  { key: "ammonium", label: "Ammonium (NH₄)", unit: "mg/l", max: 100 },
  { key: "iron", label: "Eisen (Fe)", unit: "mg/l", max: 100 },
  { key: "potassium", label: "Kalium (K)", unit: "mg/l", max: 500 },
];
const KEYS: (keyof Bounds)[] = ["criticalLow", "targetLow", "targetHigh", "criticalHigh"];
const LABELS: Record<keyof Bounds, string> = {
  criticalLow: "Kritisch unter", targetLow: "Ziel ab", targetHigh: "Ziel bis", criticalHigh: "Kritisch über",
};
function blank(): TargetSet {
  return Object.fromEntries(PARAMETERS.map(p => [p.key, { criticalLow: "", targetLow: "", targetHigh: "", criticalHigh: "" }])) as TargetSet;
}
function readSaved(): Record<string, Partial<SavedTargetSet>> {
  const raw: unknown = JSON.parse(localStorage.getItem(TARGETS_KEY) || "{}");
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Ungültiger Speicherinhalt");
  return raw as Record<string, Partial<SavedTargetSet>>;
}
export default function WaterTargetsPage() {
  const [aquariums, setAquariums] = useState<Aquarium[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [targets, setTargets] = useState<TargetSet>(blank);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);

  function load(id: string) {
    try {
      const saved = readSaved()[id] || {};
      const next = blank();
      for (const p of PARAMETERS) {
        const values = saved[p.key];
        if (!values) continue;
        for (const key of KEYS) {
          const n = values[key];
          next[p.key][key] = typeof n === "number" && Number.isFinite(n) ? String(n) : "";
        }
      }
      setTargets(next);
      setNotice("");
    } catch { setTargets(blank()); setNotice("Zielbereiche konnten nicht geladen werden."); }
    setDirty(false);
  }
  useEffect(() => {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(AQUARIUMS_KEY) || '[{"id":"wohnzimmer","name":"Wohnzimmer"}]');
      const list: Aquarium[] = Array.isArray(raw) ? raw.filter((a): a is Aquarium => Boolean(a && typeof a.id === "string" && typeof a.name === "string")) : [];
      setAquariums(list);
      const selected = localStorage.getItem(SELECTED_KEY);
      const id = list.find(a => a.id === selected)?.id || list[0]?.id || "";
      setSelectedId(id);
      if (id) load(id);
    } catch { setNotice("Aquariendaten konnten nicht geladen werden."); }
    setReady(true);
  }, []);
  function choose(id: string) {
    if (dirty && !window.confirm("Nicht gespeicherte Änderungen verwerfen?")) return;
    setSelectedId(id);
    try { localStorage.setItem(SELECTED_KEY, id); } catch { /* Auswahl ist trotzdem möglich. */ }
    load(id);
  }
  function update(parameter: Parameter, key: keyof Bounds, value: string) {
    setTargets(prev => ({ ...prev, [parameter]: { ...prev[parameter], [key]: value } }));
    setDirty(true);
    setNotice("");
  }
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedId) return;
    const valid: Partial<SavedTargetSet> = {};
    for (const p of PARAMETERS) {
      const row = targets[p.key];
      const values = KEYS.map(k => row[k].trim().replace(",", "."));
      if (values.every(v => v === "")) continue;
      if (values.some(v => v === "")) {
        setNotice(`${p.label}: Bitte alle vier Grenzen ausfüllen oder alle vier leer lassen.`); return;
      }
      if (values.some(v => !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(v))) {
        setNotice(`${p.label}: Bitte nur gültige, nicht negative Zahlen eingeben.`); return;
      }
      const nums = values.map(Number);
      if (nums.some(n => !Number.isFinite(n) || n > p.max) || nums.some((n, i) => i > 0 && n < nums[i - 1])) {
        setNotice(`${p.label}: Grenzen müssen aufsteigend sein und zwischen 0 und ${p.max} liegen.`); return;
      }
      valid[p.key] = { criticalLow: nums[0], targetLow: nums[1], targetHigh: nums[2], criticalHigh: nums[3] };
    }
    try {
      const existing = readSaved();
      localStorage.setItem(TARGETS_KEY, JSON.stringify({ ...existing, [selectedId]: valid }));
      setDirty(false);
      setNotice("Zielbereiche erfolgreich gespeichert.");
    } catch { setNotice("Speichern fehlgeschlagen. Bitte prüfe den Browserspeicher."); }
  }
  return (
    <main className="min-h-screen bg-[#0A0A0A] px-4 py-6 text-white">
      <div className="mx-auto max-w-5xl">
        <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-xs font-semibold tracking-widest text-teal-400">THALORO</p><h1 className="text-3xl font-bold">Wasserwert-Zielbereiche</h1><p className="mt-2 text-sm text-slate-400">Individuelle Grenzen für jedes Aquarium</p></div>
          <Link href="/" className="rounded-xl border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800">← Zurück zu Heute</Link>
        </header>
        {!ready ? <p>Lade Aquarien …</p> : aquariums.length === 0 ? <p>Bitte zuerst <Link href="/aquariums" className="text-teal-400 underline">ein Aquarium anlegen</Link>.</p> : (
          <form onSubmit={save} className="space-y-5">
            <section className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
              <label htmlFor="aquarium" className="mb-2 block text-sm font-semibold">Aquarium auswählen</label>
              <select id="aquarium" value={selectedId} onChange={e => choose(e.target.value)} className="w-full rounded-lg border border-slate-600 bg-slate-800 p-3 text-white">
                {aquariums.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              <p className="mt-3 text-xs text-slate-400">Leere Parameter bleiben ohne Bewertung. Alle vier Grenzen eines Parameters gehören zusammen. Die Reihenfolge lautet: kritisch unter ≤ Ziel ab ≤ Ziel bis ≤ kritisch über.</p>
            </section>
            <div className="grid gap-4 md:grid-cols-2">
              {PARAMETERS.map(p => <section key={p.key} className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
                <h2 className="mb-4 font-semibold">{p.label} <span className="text-sm font-normal text-slate-400">{p.unit}</span></h2>
                <div className="grid grid-cols-2 gap-3">
                  {KEYS.map(key => <div key={key}>
                    <label htmlFor={`${p.key}-${key}`} className="mb-1 block text-xs text-slate-300">{LABELS[key]}</label>
                    <input id={`${p.key}-${key}`} type="text" inputMode="decimal" placeholder="Nicht gesetzt" value={targets[p.key][key]} onChange={e => update(p.key, key, e.target.value)} className="w-full min-w-0 rounded-lg border border-slate-600 bg-slate-950 p-3 text-white placeholder:text-slate-500" />
                  </div>)}
                </div>
              </section>)}
            </div>
            <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
              <button type="submit" className="w-full rounded-xl bg-teal-600 px-5 py-3 font-semibold hover:bg-teal-500">Zielbereiche speichern</button>
              <p role="status" aria-live="polite" className="mt-3 text-sm text-teal-300">{notice}</p>
              <p className="mt-2 text-xs text-slate-400">Die Grenzen sind persönliche Einstellungen und noch nicht mit der Statusanzeige verbunden. Sie ersetzen keine fachliche Beurteilung der Wasserqualität.</p>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
