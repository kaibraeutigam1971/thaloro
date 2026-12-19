"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Aquarium = { id: string; name: string };
type Values = { temperature?: number; nitrate?: number; ph?: number; kh?: number; gh?: number; nitrite?: number; phosphate?: number; ammonium?: number; iron?: number; potassium?: number };
type Field = keyof Values;
type Measurement = { id: string; recordedAt: string; values: Values };
type History = Record<string, Measurement[]>;
const AQUARIUMS_KEY = "thaloro-aquariums-v1";
const SELECTED_KEY = "thaloro-selected-aquarium-v1";
const VALUES_KEY = "thaloro-water-values-v1";
const HISTORY_KEY = "thaloro-water-history-v1";
const FIELDS: { key: Field; label: string; unit: string; min: number; max: number }[] = [
  { key: "temperature", label: "Temperatur", unit: "°C", min: 0, max: 50 },
  { key: "nitrate", label: "Nitrat (NO₃)", unit: "mg/l", min: 0, max: 500 },
  { key: "ph", label: "pH-Wert", unit: "", min: 0, max: 14 },
  { key: "kh", label: "Karbonathärte (KH)", unit: "°dKH", min: 0, max: 100 },
  { key: "gh", label: "Gesamthärte (GH)", unit: "°dGH", min: 0, max: 100 },
  { key: "nitrite", label: "Nitrit (NO₂)", unit: "mg/l", min: 0, max: 100 },
  { key: "phosphate", label: "Phosphat (PO₄)", unit: "mg/l", min: 0, max: 100 },
  { key: "ammonium", label: "Ammonium (NH₄)", unit: "mg/l", min: 0, max: 100 },
  { key: "iron", label: "Eisen (Fe)", unit: "mg/l", min: 0, max: 100 },
  { key: "potassium", label: "Kalium (K)", unit: "mg/l", min: 0, max: 500 },
];
const EMPTY: Record<Field, string> = { temperature: "", nitrate: "", ph: "", kh: "", gh: "", nitrite: "", phosphate: "", ammonium: "", iron: "", potassium: "" };

function readObject(key: string): Record<string, unknown> {
  const data: unknown = JSON.parse(localStorage.getItem(key) || "{}");
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Ungültige gespeicherte Daten");
  return data as Record<string, unknown>;
}
function valuesFor(id: string): Values {
  const value = readObject(VALUES_KEY)[id];
  return value && typeof value === "object" && !Array.isArray(value) ? value as Values : {};
}
function historyFor(id: string): Measurement[] {
  const records = readObject(HISTORY_KEY)[id];
  return Array.isArray(records) ? records.filter((item): item is Measurement =>
    Boolean(item && typeof item.id === "string" && typeof item.recordedAt === "string" && item.values && typeof item.values === "object")) : [];
}
function formatDate(date: string) {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "Datum unbekannt" : parsed.toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" });
}


type Range = 7 | 30 | 90 | "all";
const CHART_COLORS: Record<Field, string> = { temperature: "#38bdf8", nitrate: "#34d399", ph: "#c084fc", kh: "#fbbf24", gh: "#fb923c", nitrite: "#f87171", phosphate: "#22d3ee", ammonium: "#a3e635", iron: "#f472b6", potassium: "#818cf8" };

function ValueChart({ field, records }: { field: typeof FIELDS[number]; records: Measurement[] }) {
  const [activePoint, setActivePoint] = useState<string | null>(null);
  const points = records
    .map(record => ({ id: record.id, date: new Date(record.recordedAt).getTime(), value: record.values[field.key] }))
    .filter((point): point is { id: string; date: number; value: number } => Number.isFinite(point.date) && typeof point.value === "number" && Number.isFinite(point.value))
    .sort((a, b) => a.date - b.date);
  const values = points.map(p => p.value);
    const low = points.length ? Math.min(...values) : 0;
    const high = points.length ? Math.max(...values) : 0;
    // Wasserparameter sind nicht negativ; pH wird ebenfalls innerhalb 0 bis 14 angezeigt.
    const floor = 0;
    const ceiling = field.key === "ph" ? 14 : field.max;
    const spread = high - low;
    const padding = spread > 0 ? spread * 0.15 : Math.max(high * 0.1, field.key === "ph" ? 0.2 : 0.05);
    let min = Math.max(floor, low - padding);
    let max = Math.min(ceiling, high + padding);
    if (max <= min) max = Math.min(ceiling, min + 0.1);
    if (max <= min) min = Math.max(floor, max - 0.1);
  const first = points[0]?.date ?? 0, last = points[points.length - 1]?.date ?? 0;
  // Gleichmäßige Abstände pro Messung verhindern senkrechte Linien auch
  // bei gleichen oder nahezu gleichen Zeitstempeln. Die Reihenfolge bleibt zeitlich.
  // Die X-Achse zeigt damit die Messreihenfolge, nicht maßstabsgetreue Zeitabstände.
  const x = (_date: number, index: number) =>
    points.length <= 1 ? 170 : 58 + (index / (points.length - 1)) * 225;
  const y = (value: number) => 125 - (value - min) / (max - min) * 100;
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"} ${x(p.date, i)} ${y(p.value)}`).join(" ");
  const fmt = (date: number) => new Date(date).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const selected = activePoint === null ? null : points.find(p => p.id === activePoint) ?? null;
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-950 p-4">
      <h3 className="text-sm font-semibold">{field.label} {field.unit && `(${field.unit})`}</h3>
      {points.length === 0 ? <p className="mt-6 text-sm text-slate-400">Keine Messwerte im gewählten Zeitraum.</p> : (
        <>
          <svg viewBox="0 0 320 160" className="mt-3 w-full" role="group" aria-label={`${field.label}: ${points.length} Messpunkte, von ${low} bis ${high}. Messpunkte sind anklickbar.`}>
            {[25, 75, 125].map(n => {
              const tick = max - (n - 25) / 100 * (max - min);
              return <g key={n}>
                <line x1="58" x2="283" y1={n} y2={n} stroke="#334155" strokeDasharray="3 4" />
                <text x="50" y={n + 4} textAnchor="end" fill="#cbd5e1" fontSize="11">{Number(tick.toFixed(2)).toLocaleString("de-DE")}</text>
              </g>;
            })}
            {points.length > 1 && <path d={line} fill="none" stroke={CHART_COLORS[field.key]} strokeWidth="2.5" strokeLinejoin="round" />}
            {points.map((point, i) => <g key={point.id}>
              <circle cx={x(point.date, i)} cy={y(point.value)} r={points.length === 1 ? "7" : "5"} fill={CHART_COLORS[field.key]} />
              <circle cx={x(point.date, i)} cy={y(point.value)} r="15" fill="transparent" role="button" tabIndex={0}
                aria-label={`${fmt(point.date)}: ${point.value} ${field.unit}`}
                onClick={() => setActivePoint(point.id)}
                onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActivePoint(point.id); } }}>
                <title>{`${fmt(point.date)}: ${point.value} ${field.unit}`}</title>
              </circle>
            </g>)}
            <text x="58" y="153" fill="#cbd5e1" fontSize="10">{fmt(first)}</text>
            {points.length > 1 && <text x="283" y="153" textAnchor="end" fill="#cbd5e1" fontSize="10">{fmt(last)}</text>}
          </svg>
          {selected && <p role="status" className="mt-2 rounded-lg border border-teal-700 bg-slate-900 p-2 text-sm text-teal-200">
            {fmt(selected.date)} Uhr · {selected.value} {field.unit}
            <button type="button" onClick={() => setActivePoint(null)} className="ml-3 underline">Schließen</button>
          </p>}
          <p className="mt-2 text-xs text-slate-400">{points.length} Messpunkt{points.length !== 1 ? "e" : ""} · Zuletzt: {points[points.length - 1].value} {field.unit}</p>
        </>
      )}
    </div>
  );
}
export default function WaterValuesPage() {
  const [aquariums, setAquariums] = useState<Aquarium[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [inputs, setInputs] = useState<Record<Field, string>>(EMPTY);
  const [history, setHistory] = useState<Measurement[]>([]);
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);
  const [range, setRange] = useState<Range>("all");
    const [editingId, setEditingId] = useState<string | null>(null);
    const [measuredAt, setMeasuredAt] = useState("");
    const toLocalInput = (iso: string) => {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return "";
      const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
      return local.toISOString().slice(0, 16);
    };
    function resetEditor() {
      setEditingId(null);
      setMeasuredAt(toLocalInput(new Date().toISOString()));
    }
    function editRecord(record: Measurement) {
      setEditingId(record.id);
      setMeasuredAt(toLocalInput(record.recordedAt));
      setInputs(Object.fromEntries(FIELDS.map(field => [field.key, record.values[field.key]?.toString() ?? ""])) as Record<Field, string>);
      setNotice("Messung bearbeiten und Änderungen speichern.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function persistHistory(next: Measurement[], message: string) {
      try {
        const all = readObject(HISTORY_KEY);
        localStorage.setItem(HISTORY_KEY, JSON.stringify({ ...all, [selectedId]: next }));
        setHistory(next);
        const latest = [...next].sort((a,b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())[0];
        const current = readObject(VALUES_KEY);
        localStorage.setItem(VALUES_KEY, JSON.stringify({ ...current, [selectedId]: latest?.values ?? {} }));
        loadValues(selectedId);
        resetEditor();
        setNotice(message);
      } catch { setNotice("Änderung konnte nicht gespeichert werden."); }
    }
    function deleteRecord(record: Measurement) {
      if (!window.confirm(`Messung vom ${formatDate(record.recordedAt)} wirklich löschen?`)) return;
      persistHistory(history.filter(item => item.id !== record.id), "Messung gelöscht.");
    }

  function loadValues(id: string) {
    try {
      const saved = valuesFor(id);
      setInputs(Object.fromEntries(FIELDS.map(field => [field.key, saved[field.key]?.toString() ?? ""])) as Record<Field, string>);
    setHistory(historyFor(id));
      setNotice("");
    } catch {
      setInputs(EMPTY);
      setHistory([]);
      setNotice("Gespeicherte Messwerte konnten nicht geladen werden.");
    }
  }

  useEffect(() => {
    try {
      const raw = localStorage.getItem(AQUARIUMS_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [{ id: "wohnzimmer", name: "Wohnzimmer" }];
      const list = Array.isArray(parsed) ? parsed.filter((a): a is Aquarium => Boolean(a && typeof a.id === "string" && typeof a.name === "string")) : [];
      setAquariums(list);
      const stored = localStorage.getItem(SELECTED_KEY);
      const id = list.find(a => a.id === stored)?.id ?? list[0]?.id ?? "";
      setSelectedId(id);
      if (id) loadValues(id);
    } catch { setNotice("Gespeicherte Aquariendaten konnten nicht geladen werden."); }
    setMeasuredAt(toLocalInput(new Date().toISOString()));
    setReady(true);
  }, []);

  function changeAquarium(id: string) {
    setSelectedId(id);
    try { localStorage.setItem(SELECTED_KEY, id); } catch { setNotice("Aquariumauswahl konnte nicht gespeichert werden."); }
    loadValues(id);
  }

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId) return;
    const values: Values = {};
    for (const field of FIELDS) {
      const raw = inputs[field.key].trim().replace(",", ".");
      if (!raw) continue;
      if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)) {
        setNotice(`Bitte für ${field.label} eine gültige Zahl eingeben.`);
        return;
      }
      const value = Number(raw);
      if (!Number.isFinite(value) || value < field.min || value > field.max) {
        setNotice(`Bitte für ${field.label} einen Wert zwischen ${field.min} und ${field.max} eingeben.`);
        return;
      }
      values[field.key] = value;
    }
    if (Object.keys(values).length === 0) {
      setNotice("Bitte mindestens einen Messwert eingeben.");
      return;
    }
    try {
      const current = readObject(VALUES_KEY);
      const allHistory = readObject(HISTORY_KEY);
      const date = new Date(measuredAt);
        if (!measuredAt || Number.isNaN(date.getTime()) || date.getTime() > Date.now()) {
          setNotice("Bitte ein gültiges Messdatum wählen, das nicht in der Zukunft liegt.");
          return;
        }
        const record: Measurement = { id: editingId ?? crypto.randomUUID(), recordedAt: date.toISOString(), values };
      const existing = historyFor(selectedId);
      const updated = [record, ...existing.filter(item => item.id !== editingId)].sort((a,b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
      // Erst die Historie speichern, danach die aktuellen Dashboard-Werte.
      localStorage.setItem(HISTORY_KEY, JSON.stringify({ ...allHistory, [selectedId]: updated }));
      localStorage.setItem(VALUES_KEY, JSON.stringify({ ...current, [selectedId]: updated[0]?.values ?? {} }));
      setHistory(updated);
      resetEditor();
        setNotice(editingId ? "Messung aktualisiert." : "Messung gespeichert. Die aktuellen Werte erscheinen auf „Heute“.");
    } catch { setNotice("Speichern fehlgeschlagen. Bitte prüfe den Browserspeicher."); }
  }

  return (
    <main className="min-h-screen bg-[#0A0A0A] px-4 py-6 text-white">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-widest text-teal-400">THALORO</p>
            <h1 className="text-3xl font-bold">Wasserwerte</h1>
            <p className="mt-1 text-sm text-sky-200">Messwerte für deine Aquarien verwalten</p>
          </div>
          <Link href="/" className="rounded-xl border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800">← Zurück zu Heute</Link>
        </header>
        <section className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
          {!ready ? <p>Lade Aquarien …</p> : aquariums.length === 0 ? (
            <p>Du hast noch keine Aquarien angelegt. <Link className="text-teal-400 underline" href="/aquariums">Aquarium anlegen</Link></p>
          ) : (
            <form onSubmit={save} className="space-y-5">
              <div>
                <label htmlFor="aquarium" className="mb-2 block text-sm font-semibold">Aquarium auswählen</label>
                <select id="aquarium" value={selectedId} onChange={e => changeAquarium(e.target.value)} className="w-full rounded-lg border border-slate-600 bg-slate-800 p-3 text-white">
                  {aquariums.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {FIELDS.map(field => (
                  <div key={field.key}>
                    <label htmlFor={field.key} className="mb-2 block text-sm font-semibold">{field.label}{field.unit ? ` (${field.unit})` : ""}</label>
                    <input id={field.key} type="text" inputMode="decimal" placeholder="Noch kein Messwert" value={inputs[field.key]}
                      onChange={e => { setInputs(old => ({ ...old, [field.key]: e.target.value })); setNotice(""); }}
                      className="w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-white placeholder:text-slate-500" />
                  </div>
                ))}
              </div>
              <div><label htmlFor="measuredAt" className="mb-2 block text-sm font-semibold">Messdatum und Uhrzeit</label><input id="measuredAt" type="datetime-local" required value={measuredAt} onChange={e => setMeasuredAt(e.target.value)} className="w-full rounded-lg border border-slate-600 bg-slate-800 p-3 text-white" /></div>
              <p className="text-xs text-slate-400">Leere Felder bleiben ohne Messwert. Komma und Punkt sind als Dezimaltrennzeichen möglich. Beim Bearbeiten wird der vorhandene Eintrag aktualisiert.</p>
              <button type="submit" className="w-full rounded-xl bg-teal-600 px-5 py-3 font-semibold text-white hover:bg-teal-500">{editingId ? "Änderungen speichern" : "Wasserwerte speichern"}</button>
                {editingId && <button type="button" onClick={() => { loadValues(selectedId); resetEditor(); }} className="w-full rounded-xl border border-slate-600 px-5 py-3">Bearbeitung abbrechen</button>}
              <p role="status" aria-live="polite" className="text-sm text-teal-300">{notice}</p>
            </form>
          )}
        </section>
        {ready && selectedId && (
          <section className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-5">
            <h2 className="text-xl font-semibold">Wasserwert-Diagramme</h2>
            <p className="mt-1 text-sm text-slate-400">Entwicklung deiner gespeicherten Messungen</p>
            <div className="mt-4 flex flex-wrap gap-2" aria-label="Zeitraum wählen">
              {([7, 30, 90, "all"] as Range[]).map(option => (
                <button key={option} type="button" onClick={() => setRange(option)} aria-pressed={range === option}
                  className={`rounded-lg px-3 py-2 text-sm ${range === option ? "bg-teal-600 text-white" : "border border-slate-600 text-slate-300"}`}>
                  {option === "all" ? "Alle" : `${option} Tage`}
                </button>
              ))}
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {FIELDS.map(field => <ValueChart key={field.key} field={field} records={history.filter(record => range === "all" || new Date(record.recordedAt).getTime() >= Date.now() - range * 86400000)} />)}
            </div>
          </section>
        )}
        {ready && selectedId && (
          <section className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-5">
            <h2 className="text-xl font-semibold">Messwert-Historie</h2>
            <p className="mt-1 text-sm text-slate-400">Bisher gespeicherte Messungen für dieses Aquarium</p>
            {history.length === 0 ? (
              <p className="mt-5 rounded-lg border border-slate-700 p-4 text-sm text-slate-300">Noch keine Messungen in der Historie. Die nächste Speicherung wird hier angezeigt.</p>
            ) : (
              <ol className="mt-4 space-y-3">
                {history.map(record => (
                  <li key={record.id} className="rounded-xl border border-slate-700 bg-slate-950 p-4">
                    <p className="mb-3 text-sm font-semibold text-teal-300">{formatDate(record.recordedAt)}</p>
                    <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                      {FIELDS.map(field => (
                        <div key={field.key}>
                          <p className="text-xs text-slate-400">{field.label}</p>
                          <p className="mt-1 font-semibold">{typeof record.values[field.key] === "number" ? `${record.values[field.key]}${field.unit ? ` ${field.unit}` : ""}` : "–"}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 flex gap-2">
                      <button type="button" onClick={() => editRecord(record)} className="rounded-lg border border-teal-600 px-3 py-2 text-sm text-teal-300">Bearbeiten</button>
                      <button type="button" onClick={() => deleteRecord(record)} className="rounded-lg border border-red-700 px-3 py-2 text-sm text-red-300">Löschen</button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
