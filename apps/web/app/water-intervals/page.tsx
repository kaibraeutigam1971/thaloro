"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Aquarium = { id: string; name: string };
type Parameter = "temperature" | "nitrate" | "ph" | "kh" | "gh" | "nitrite" | "phosphate" | "ammonium" | "iron" | "potassium";
type Interval = { enabled: boolean; days: number; remindBeforeDays: number };
type Settings = Partial<Record<Parameter, Interval>>;
const AQUARIUMS_KEY = "thaloro-aquariums-v1";
const SELECTED_KEY = "thaloro-selected-aquarium-v1";
const INTERVALS_KEY = "thaloro-water-intervals-v1";
const PARAMETERS: { key: Parameter; name: string }[] = [
  { key: "temperature", name: "Temperatur" },
  { key: "nitrate", name: "Nitrat (NO₃)" },
  { key: "ph", name: "pH-Wert" },
  { key: "kh", name: "Karbonathärte (KH)" },
  { key: "gh", name: "Gesamthärte (GH)" },
  { key: "nitrite", name: "Nitrit (NO₂)" },
  { key: "phosphate", name: "Phosphat (PO₄)" },
  { key: "ammonium", name: "Ammonium (NH₄)" },
  { key: "iron", name: "Eisen (Fe)" },
  { key: "potassium", name: "Kalium (K)" },
];
const DEFAULT: Interval = { enabled: false, days: 7, remindBeforeDays: 1 };
function readSettings(): Record<string, Settings> {
  const parsed: unknown = JSON.parse(localStorage.getItem(INTERVALS_KEY) || "{}");
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Ungültige Einstellungen");
  return parsed as Record<string, Settings>;
}
function normalize(raw: Settings | undefined): Settings {
  const result: Settings = {};
  for (const p of PARAMETERS) {
    const entry = raw?.[p.key];
    result[p.key] = entry && typeof entry.enabled === "boolean" && Number.isInteger(entry.days) && entry.days >= 1 && entry.days <= 365 && Number.isInteger(entry.remindBeforeDays) && entry.remindBeforeDays >= 0 && entry.remindBeforeDays < entry.days
      ? { ...entry } : { ...DEFAULT };
  }
  return result;
}
export default function WaterIntervalsPage() {
  const [aquariums, setAquariums] = useState<Aquarium[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [settings, setSettings] = useState<Settings>(() => normalize(undefined));
  const [ready, setReady] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");

  function load(id: string) {
    try {
      setSettings(normalize(readSettings()[id]));
      setMessage("");
    } catch {
      setSettings(normalize(undefined));
      setMessage("Gespeicherte Einstellungen konnten nicht gelesen werden.");
    }
    setDirty(false);
  }
  useEffect(() => {
    try {
      const stored = localStorage.getItem(AQUARIUMS_KEY);
      const parsed: unknown = stored ? JSON.parse(stored) : [{ id: "wohnzimmer", name: "Wohnzimmer" }];
      const list: Aquarium[] = Array.isArray(parsed) ? parsed.filter((a): a is Aquarium => Boolean(a && typeof a.id === "string" && typeof a.name === "string")) : [];
      setAquariums(list);
      const previous = localStorage.getItem(SELECTED_KEY);
      const id = list.find(a => a.id === previous)?.id ?? list[0]?.id ?? "";
      setSelectedId(id);
      if (id) load(id);
    } catch { setMessage("Aquariendaten konnten nicht geladen werden."); }
    setReady(true);
  }, []);
  function choose(id: string) {
    if (dirty && !window.confirm("Nicht gespeicherte Änderungen verwerfen?")) return;
    setSelectedId(id);
    try { localStorage.setItem(SELECTED_KEY, id); } catch { /* Auswahl bleibt lokal aktiv. */ }
    load(id);
  }
  function update(key: Parameter, patch: Partial<Interval>) {
    setSettings(previous => ({ ...previous, [key]: { ...(previous[key] ?? DEFAULT), ...patch } }));
    setDirty(true);
    setMessage("");
  }
  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId) return;
    for (const p of PARAMETERS) {
      const item = settings[p.key];
      if (!item || !Number.isInteger(item.days) || item.days < 1 || item.days > 365 || !Number.isInteger(item.remindBeforeDays) || item.remindBeforeDays < 0 || item.remindBeforeDays >= item.days) {
        setMessage(`${p.name}: Intervall muss 1–365 Tage betragen; die Vorwarnung muss kleiner als das Intervall sein.`);
        return;
      }
    }
    try {
      const saved = readSettings();
      localStorage.setItem(INTERVALS_KEY, JSON.stringify({ ...saved, [selectedId]: settings }));
      setDirty(false);
      setMessage("Messintervalle erfolgreich gespeichert.");
    } catch { setMessage("Speichern fehlgeschlagen. Bitte prüfe den Browserspeicher."); }
  }
  return (
    <main className="min-h-screen bg-[#0A0A0A] px-4 py-6 text-white">
      <div className="mx-auto max-w-4xl">
        <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-widest text-teal-400">THALORO</p>
            <h1 className="text-3xl font-bold">Messintervalle</h1>
            <p className="mt-2 text-sm text-slate-400">Individuelle Messrhythmen und Vorwarnungen je Aquarium</p>
          </div>
          <Link href="/" className="rounded-xl border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800">← Zurück zu Heute</Link>
        </header>
        {!ready ? <p>Lade Aquarien …</p> : aquariums.length === 0 ? (
          <p>Bitte zuerst <Link href="/aquariums" className="text-teal-400 underline">ein Aquarium anlegen</Link>.</p>
        ) : (
          <form onSubmit={save} className="space-y-5">
            <section className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
              <label htmlFor="aquarium" className="mb-2 block text-sm font-semibold">Aquarium auswählen</label>
              <select id="aquarium" value={selectedId} onChange={e => choose(e.target.value)} className="w-full rounded-lg border border-slate-600 bg-slate-800 p-3 text-white">
                {aquariums.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              <p className="mt-3 text-xs text-slate-400">Alle Erinnerungen sind zunächst deaktiviert. Die Vorwarnung wird in Tagen vor dem nächsten Messtermin festgelegt.</p>
            </section>
            <div className="grid gap-4 md:grid-cols-2">
              {PARAMETERS.map(p => {
                const item = settings[p.key] ?? DEFAULT;
                return <section key={p.key} className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h2 className="font-semibold">{p.name}</h2>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
                      <input type="checkbox" checked={item.enabled} onChange={e => update(p.key, { enabled: e.target.checked })} className="h-4 w-4 accent-teal-500" /> Aktiv
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor={`${p.key}-days`} className="mb-2 block text-xs text-slate-300">Alle wie viele Tage?</label>
                      <input id={`${p.key}-days`} type="number" min="1" max="365" step="1" disabled={!item.enabled} value={item.days} onChange={e => update(p.key, { days: e.target.value === "" ? 0 : Number(e.target.value) })} className="w-full min-w-0 rounded-lg border border-slate-600 bg-slate-950 p-3 text-white disabled:opacity-40" />
                    </div>
                    <div>
                      <label htmlFor={`${p.key}-before`} className="mb-2 block text-xs text-slate-300">Vorwarnung (Tage)</label>
                      <input id={`${p.key}-before`} type="number" min="0" max="364" step="1" disabled={!item.enabled} value={item.remindBeforeDays} onChange={e => update(p.key, { remindBeforeDays: e.target.value === "" ? -1 : Number(e.target.value) })} className="w-full min-w-0 rounded-lg border border-slate-600 bg-slate-950 p-3 text-white disabled:opacity-40" />
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-400">{item.enabled ? `Messung alle ${item.days} Tage, Hinweis ${item.remindBeforeDays} Tage vorher.` : "Keine Erinnerung aktiviert"}</p>
                </section>;
              })}
            </div>
            <section className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
              <button type="submit" className="w-full rounded-xl bg-teal-600 px-5 py-3 font-semibold hover:bg-teal-500">Messintervalle speichern</button>
              <p role="status" aria-live="polite" className="mt-3 text-sm text-teal-300">{message}</p>
              <p className="mt-2 text-xs text-slate-400">Diese Seite speichert nur Einstellungen. Fälligkeiten und Erinnerungen im Heute-Dashboard ergänzen wir im nächsten Schritt. Es werden noch keine Benachrichtigungen versendet.</p>
            </section>
          </form>
        )}
      </div>
    </main>
  );
}
