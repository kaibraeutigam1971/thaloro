"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AquariumSwitcher } from "../components/dashboard/aquarium-switcher";
import { MetricCard } from "../components/dashboard/metric-card";
import QuickActions from "../components/dashboard/quick-actions";
import { TasksList } from "../components/dashboard/tasks-list";
import { aquarium } from "../lib/data/aquarium";
const AQUARIUMS_KEY = "thaloro-aquariums-v1";
const SELECTED_KEY = "thaloro-selected-aquarium-v1";
const VALUES_KEY = "thaloro-water-values-v1";
const TARGETS_KEY = "thaloro-water-targets-v1";
const HISTORY_KEY = "thaloro-water-history-v1";
const INTERVALS_KEY = "thaloro-water-intervals-v1";
type Parameter = "temperature" | "nitrate" | "ph" | "kh" | "gh" | "nitrite" | "phosphate" | "ammonium" | "iron" | "potassium";
type WaterValues = Partial<Record<Parameter, number>>;
type Bounds = { criticalLow: number; targetLow: number; targetHigh: number; criticalHigh: number };
type Targets = Partial<Record<Parameter, Bounds>>;
type Profile = { id: string; name: string };
type Interval = { enabled: boolean; days: number; remindBeforeDays: number };
type Intervals = Partial<Record<Parameter, Interval>>;
type Current = { profile: Profile | null; values: WaterValues | null; targets: Targets; measuredAt: Partial<Record<Parameter, string>>; intervals: Intervals };
const PARAMETERS: { key: Parameter; name: string; unit: string }[] = [
  { key: "temperature", name: "Temperatur", unit: "°C" },
  { key: "nitrate", name: "Nitrat", unit: "mg/l" },
  { key: "ph", name: "pH", unit: "" },
  { key: "kh", name: "KH", unit: "°dKH" },
  { key: "gh", name: "GH", unit: "°dGH" },
  { key: "nitrite", name: "Nitrit", unit: "mg/l" },
  { key: "phosphate", name: "Phosphat", unit: "mg/l" },
  { key: "ammonium", name: "Ammonium", unit: "mg/l" },
  { key: "iron", name: "Eisen", unit: "mg/l" },
  { key: "potassium", name: "Kalium", unit: "mg/l" },
];
function readMap(key: string): Record<string, unknown> {
  const data: unknown = JSON.parse(localStorage.getItem(key) || "{}");
  return data && typeof data === "object" && !Array.isArray(data) ? data as Record<string, unknown> : {};
}
function getCurrent(): Current {
  try {
    const raw = localStorage.getItem(AQUARIUMS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [{ id: "wohnzimmer", name: "Wohnzimmer" }];
    if (!Array.isArray(parsed)) return { profile: null, values: null, targets: {}, measuredAt: {}, intervals: {} };
    const profiles = parsed.filter((p): p is Profile => Boolean(p && typeof p.id === "string" && typeof p.name === "string"));
    const chosen = localStorage.getItem(SELECTED_KEY);
    const profile = profiles.find(p => p.id === chosen) ?? profiles[0] ?? null;
    if (!profile) return { profile: null, values: null, targets: {}, measuredAt: {}, intervals: {} };
    const saved = readMap(VALUES_KEY)[profile.id];
    const values = saved && typeof saved === "object" && !Array.isArray(saved)
      ? saved as WaterValues
      : profile.name === "Wohnzimmer"
        ? { temperature: aquarium.temperature, nitrate: aquarium.nitrate, ph: aquarium.ph, kh: aquarium.kh }
        : null;
    const targetData = readMap(TARGETS_KEY)[profile.id];
    const targets = targetData && typeof targetData === "object" && !Array.isArray(targetData) ? targetData as Targets : {};
    const measuredAt: Partial<Record<Parameter, string>> = {};
    const records = readMap(HISTORY_KEY)[profile.id];
    if (Array.isArray(records)) {
      for (const record of records) {
        if (!record || typeof record.recordedAt !== "string" || !record.values || typeof record.values !== "object") continue;
        const time = new Date(record.recordedAt).getTime();
        if (!Number.isFinite(time) || time > Date.now()) continue;
        for (const p of PARAMETERS) {
          const value = record.values[p.key];
          if (typeof value !== "number" || !Number.isFinite(value)) continue;
          const previous = measuredAt[p.key];
          if (!previous || time > new Date(previous).getTime()) measuredAt[p.key] = record.recordedAt;
        }
      }
    }
    const intervalData = readMap(INTERVALS_KEY)[profile.id];
    const intervals = intervalData && typeof intervalData === "object" && !Array.isArray(intervalData) ? intervalData as Intervals : {};
    return { profile, values, targets, measuredAt, intervals };
  } catch { return { profile: null, values: null, targets: {}, measuredAt: {}, intervals: {} }; }
}
function display(value: number | undefined, unit = "") {
  return typeof value === "number" && Number.isFinite(value) ? `${value}${unit}` : "Noch kein Messwert";
}
type Level = "critical" | "warning" | "good" | "unknown";
function assess(value: number | undefined, b: Bounds | undefined): { level: Level; explanation: string } {
  if (typeof value !== "number" || !Number.isFinite(value) || !b ||
    ![b.criticalLow, b.targetLow, b.targetHigh, b.criticalHigh].every(n => typeof n === "number" && Number.isFinite(n)) ||
    !(b.criticalLow <= b.targetLow && b.targetLow <= b.targetHigh && b.targetHigh <= b.criticalHigh)) {
    return { level: "unknown", explanation: "Nicht bewertet" };
  }
  if (value < b.criticalLow) return { level: "critical", explanation: "Kritische Untergrenze unterschritten" };
  if (value > b.criticalHigh) return { level: "critical", explanation: "Kritische Obergrenze überschritten" };
  if (value < b.targetLow) return { level: "warning", explanation: "Unter dem Zielbereich" };
  if (value > b.targetHigh) return { level: "warning", explanation: "Über dem Zielbereich" };
  return { level: "good", explanation: "Im Zielbereich" };
}
function evaluate(current: Current) {
  const critical: string[] = [];
  const warning: string[] = [];
  let good = 0;
  let missing = 0;
  for (const p of PARAMETERS) {
    const value = current.values?.[p.key];
    const b = current.targets[p.key];
    const result = assess(value, b);
    if (result.level === "unknown") { missing++; continue; }
    const description = `${p.name}: ${value}${p.unit ? ` ${p.unit}` : ""} (${result.explanation.toLowerCase()}; Ziel: ${b!.targetLow}–${b!.targetHigh}${p.unit ? ` ${p.unit}` : ""})`;
    if (result.level === "critical") critical.push(description);
    else if (result.level === "warning") warning.push(description);
    else good++;
  }
  return { critical, warning, good, missing };
}
export default function Home() {
  const [current, setCurrent] = useState<Current>({ profile: null, values: null, targets: {}, measuredAt: {}, intervals: {} });
  const [today, setToday] = useState("");
  const [now, setNow] = useState<number | null>(null);
  const [testMode, setTestMode] = useState<"off" | "current" | "soon" | "overdue" | "missing">("off");
  useEffect(() => {
    const refresh = () => setCurrent(getCurrent());
    const updateClock = () => {
      setNow(Date.now());
      setToday(new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short", year: "numeric" }).format(new Date()));
    };
    refresh();
    updateClock();
    const timer = window.setInterval(updateClock, 60_000);
    window.addEventListener("thaloro:aquarium-selected", refresh);
    window.addEventListener("storage", refresh);
    const onFocus = () => { refresh(); updateClock(); };
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("thaloro:aquarium-selected", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", onFocus);
    };
  }, []);
  const freshness = (key: Parameter) => {
    const date = current.measuredAt[key];
    if (!date) return "Kein Messzeitpunkt vorhanden";
    const timestamp = new Date(date).getTime();
    if (!Number.isFinite(timestamp)) return "Kein gültiger Messzeitpunkt";
    const age = now === null ? "" : now >= timestamp
      ? (now - timestamp < 3600000 ? " · vor weniger als 1 Stunde" :
        now - timestamp < 86400000 ? ` · vor ${Math.floor((now - timestamp) / 3600000)} Std.` :
        ` · vor ${Math.floor((now - timestamp) / 86400000)} Tagen`)
      : "";
    return `Gemessen: ${new Intl.DateTimeFormat("de-DE", { dateStyle: "short", timeStyle: "short" }).format(new Date(timestamp))}${age}`;
  };
  const reminderFor = (key: Parameter) => {
    const interval = current.intervals[key];
    if (!interval?.enabled || !Number.isInteger(interval.days) || interval.days < 1 || interval.days > 365 || !Number.isInteger(interval.remindBeforeDays) || interval.remindBeforeDays < 0 || interval.remindBeforeDays >= interval.days) return null;
    const measured = current.measuredAt[key];
    if (!measured) return { level: "missing" as const, text: "Noch keine Messung – Messung erforderlich" };
    const timestamp = new Date(measured).getTime();
    if (!Number.isFinite(timestamp) || now === null) return null;
    const due = timestamp + interval.days * 86400000;
    const remaining = due - now;
    const dueText = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" }).format(new Date(due));
    if (remaining < 0) return { level: "overdue" as const, text: `Überfällig seit ${dueText}` };
    if (remaining <= interval.remindBeforeDays * 86400000) return { level: "soon" as const, text: `Bald fällig: ${dueText}` };
    return { level: "current" as const, text: `Nächste Messung: ${dueText}` };
  };
  const reminderStyles = { missing: "text-slate-700", overdue: "text-red-700", soon: "text-amber-800", current: "text-green-700" };
  const reminders = PARAMETERS.map(parameter => ({ parameter, reminder: reminderFor(parameter.key) })).filter(item => item.reminder !== null);
  const result = evaluate(current);
  const statusFor = (key: Parameter): Level => assess(current.values?.[key], current.targets[key]).level;
  const statusStyle = {
    critical: "border-red-500 bg-red-50 text-red-700",
    warning: "border-amber-400 bg-amber-50 text-amber-800",
    good: "border-green-500 bg-green-50 text-green-700",
    unknown: "border-slate-300 bg-slate-50 text-slate-600",
  };
  const level = result.critical.length ? "critical" : result.warning.length ? "warning" : result.good ? "good" : "unknown";
  const style = {
    critical: { border: "border-red-600", heading: "text-red-700", title: "Handeln" },
    warning: { border: "border-amber-500", heading: "text-amber-700", title: "Achtung" },
    good: { border: "border-green-600", heading: "text-green-700", title: "Zielbereiche eingehalten" },
    unknown: { border: "border-slate-400", heading: "text-slate-700", title: "Noch keine Bewertung möglich" },
  }[level];
  const messages = [...result.critical.map(s => `Kritisch: ${s}`), ...result.warning.map(s => `Außerhalb des Zielbereichs: ${s}`)];
  return (
    <main className="min-h-screen bg-[#F4F7F6] p-4">
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex items-center gap-3">
          <Image src="/Thaloro-Logo.png" alt="Thaloro-Logo" width={72} height={48} className="h-12 w-auto object-contain" priority />
          <h1 className="text-3xl font-semibold text-[#1C2B2A]">Heute</h1>
        </div>
        <p className="mb-4 text-sm text-[#5E706E]">{today || "Heute"}</p>
        <AquariumSwitcher />
        <section className={`mt-3 rounded-xl border-l-4 bg-white p-4 shadow-sm ${style.border}`} aria-live="polite">
          <h2 className={`font-semibold ${style.heading}`}>{style.title}</h2>
          {messages.length ? (
            <ul className="mt-2 space-y-1 text-sm text-[#1C2B2A]">
              {messages.map(message => <li key={message}>{message}</li>)}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-[#1C2B2A]">
              {result.good ? `${result.good} bewertete Wasserwerte liegen im Zielbereich.` : "Für dieses Aquarium fehlen Messwerte oder eingestellte Zielbereiche."}
            </p>
          )}
          {result.missing > 0 && <p className="mt-2 text-xs text-[#5E706E]">{result.missing} von 10 Parametern sind noch nicht bewertbar.</p>}
        </section>
        <div className="mt-3 flex justify-end">
          <Link href="/water-targets" className="rounded-lg border border-[#C5D6D3] bg-white px-3 py-2 text-sm font-medium text-[#0F6E6B] hover:bg-[#EAF4F2]">Zielbereiche bearbeiten</Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <MetricCard label="Temperatur" value={display(current.values?.temperature, " °C")} />
          <MetricCard label="Nitrat" value={display(current.values?.nitrate, " mg/l")} />
          <MetricCard label="pH" value={display(current.values?.ph)} />
          <MetricCard label="KH" value={display(current.values?.kh)} />
        </div>
        <section className="mt-4 rounded-xl border border-[#DCE6E3] bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-[#1C2B2A]">Wasserwerte im Überblick</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {PARAMETERS.map(p => {
              const state = statusFor(p.key);
              return (
                <div key={p.key} className={`rounded-lg border-l-4 p-3 ${statusStyle[state]}`}>
                  <div className="text-xs font-medium">{p.name}</div>
                  <div className="mt-1 text-base font-semibold">{display(current.values?.[p.key], p.unit ? ` ${p.unit}` : "")}</div>
                  {current.targets[p.key] && state !== "unknown" && (
                    <div className="mt-1 text-xs">Ziel: {current.targets[p.key]!.targetLow}–{current.targets[p.key]!.targetHigh}{p.unit ? ` ${p.unit}` : ""}</div>
                  )}
                  <div className="mt-1 text-xs">{assess(current.values?.[p.key], current.targets[p.key]).explanation}</div>
                  <div className="mt-2 text-xs opacity-80">{freshness(p.key)}</div>
                </div>
              );
            })}
          </div>
        </section>
        <section className="mt-4 rounded-xl border border-[#DCE6E3] bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-[#1C2B2A]">Mess-Erinnerungen</h2>
            <Link href="/water-intervals" className="text-sm font-medium text-[#0F6E6B] hover:underline">Intervalle einstellen</Link>
          </div>
          <div className="mt-3 rounded-lg border border-dashed border-[#B8CECA] bg-[#F4F7F6] p-3">
            <label htmlFor="reminder-test-mode" className="block text-xs font-semibold text-[#1C2B2A]">Testmodus (nur Vorschau)</label>
            <select id="reminder-test-mode" value={testMode} onChange={e => setTestMode(e.target.value as typeof testMode)}
              className="mt-2 w-full rounded-lg border border-[#C5D6D3] bg-white px-3 py-2 text-sm text-[#1C2B2A]">
              <option value="off">Aus – echte Erinnerungen</option>
              <option value="current">Grün – aktuell</option>
              <option value="soon">Gelb – bald fällig</option>
              <option value="overdue">Rot – überfällig</option>
              <option value="missing">Grau – noch keine Messung</option>
            </select>
            {testMode !== "off" && (
              <div role="status" className="mt-3 rounded-lg border border-[#C5D6D3] bg-white p-3 text-sm">
                <p className="font-semibold text-[#1C2B2A]">Simulation – keine echte Erinnerung</p>
                <p className={`mt-1 ${reminderStyles[testMode]}`}>
                  {testMode === "current" ? "Aktuell: Nächste Messung liegt noch außerhalb der Vorwarnzeit." :
                   testMode === "soon" ? "Bald fällig: Die Vorwarnzeit ist erreicht." :
                   testMode === "overdue" ? "Überfällig: Der Messtermin wurde überschritten." :
                   "Noch keine Messung: Es ist kein Messzeitpunkt vorhanden."}
                </p>
                <button type="button" onClick={() => setTestMode("off")} className="mt-2 text-xs font-semibold text-[#0F6E6B] underline">Testmodus beenden</button>
              </div>
            )}
            <p className="mt-2 text-xs text-[#5E706E]">Nur eine Vorschau. Wasserwerte, Historie und Intervalle werden nicht verändert. Beim Neuladen ist der Testmodus aus.</p>
          </div>
          {reminders.length === 0 ? <p className="mt-2 text-sm text-[#5E706E]">Für dieses Aquarium sind keine Mess-Erinnerungen aktiviert.</p> : (
            <ul className="mt-3 space-y-2">
              {reminders.map(({ parameter, reminder }) => reminder && (
                <li key={parameter.key} className="flex flex-wrap items-start justify-between gap-2 rounded-lg bg-[#F4F7F6] p-3 text-sm">
                  <span className="font-medium text-[#1C2B2A]">{parameter.name}</span>
                  <span className={reminderStyles[reminder.level]}>{reminder.text}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <div className="mt-4"><QuickActions /></div>
        <div className="mt-4"><TasksList /></div>
      </div>
    </main>
  );
}
