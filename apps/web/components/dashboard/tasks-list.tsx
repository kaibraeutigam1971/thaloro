"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Parameter = "temperature" | "nitrate" | "ph" | "kh" | "gh" | "nitrite" | "phosphate" | "ammonium" | "iron" | "potassium";
type ManagedTask = { id: string; title: string; aquariumId: string; dueDate: string; repeatDays: number; completed: boolean };
type Aquarium = { id: string; name: string };
type Interval = { enabled: boolean; days: number; remindBeforeDays: number };
type Measurement = { recordedAt?: string; values?: Partial<Record<Parameter, number>> };
type DisplayTask = { id: string; title: string; detail: string; source: "managed" | "measurement"; sourceId: string; kind: "overdue" | "today" | "soon" | "upcoming" | "missing" | "unscheduled" };
const PARAMS: { key: Parameter; label: string }[] = [
  { key: "temperature", label: "Temperatur" }, { key: "nitrate", label: "Nitrat (NO₃)" },
  { key: "ph", label: "pH" }, { key: "kh", label: "KH" }, { key: "gh", label: "GH" },
  { key: "nitrite", label: "Nitrit (NO₂)" }, { key: "phosphate", label: "Phosphat (PO₄)" },
  { key: "ammonium", label: "Ammonium (NH₄)" }, { key: "iron", label: "Eisen (Fe)" },
  { key: "potassium", label: "Kalium (K)" },
];
const DAY = 86400000;
function readMap(key: string): Record<string, unknown> {
  const data: unknown = JSON.parse(localStorage.getItem(key) || "{}");
  return data && typeof data === "object" && !Array.isArray(data) ? data as Record<string, unknown> : {};
}
function localDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function getTasks(): { due: DisplayTask[]; upcoming: DisplayTask[]; unscheduled: DisplayTask[]; hiddenOtherAquariums: number } {
  const now = Date.now();
  const today = localDate(new Date(now));
  const selected = localStorage.getItem("thaloro-selected-aquarium-v1");
  const aquariumsRaw: unknown = JSON.parse(localStorage.getItem("thaloro-aquariums-v1") || "[]");
  const aquariums: Aquarium[] = Array.isArray(aquariumsRaw) ? aquariumsRaw.filter((a): a is Aquarium => Boolean(a && typeof a.id === "string" && typeof a.name === "string")) : [];
  const activeId = aquariums.some(a => a.id === selected) ? selected : aquariums[0]?.id ?? null;
  const raw: unknown = JSON.parse(localStorage.getItem("thaloro-managed-tasks-v1") || "[]");
  const managed: ManagedTask[] = Array.isArray(raw) ? raw.filter((t): t is ManagedTask => Boolean(t && typeof t.id === "string" && typeof t.title === "string" && typeof t.completed === "boolean")) : [];
  const due: DisplayTask[] = [];
  const upcoming: DisplayTask[] = [];
  const unscheduled: DisplayTask[] = [];
  for (const t of managed) {
    if (t.completed || (t.aquariumId && t.aquariumId !== activeId)) continue;
    const date = typeof t.dueDate === "string" ? t.dueDate : "";
    const detail = date ? `Fällig: ${date.split("-").reverse().join(".")}` : "Ohne Fälligkeit";
    const item: DisplayTask = { id: `task-${t.id}`, source: "managed", sourceId: t.id, title: t.title, detail, kind: date && date < today ? "overdue" : date === today ? "today" : "upcoming" };
    if (item.kind === "overdue" || item.kind === "today") due.push(item);
    else if (date) upcoming.push(item);
    else { item.kind = "unscheduled"; unscheduled.push(item); }
  }
  const intervals = readMap("thaloro-water-intervals-v1");
  const history = readMap("thaloro-water-history-v1");
  if (activeId) {
    const settings = intervals[activeId] as Partial<Record<Parameter, Interval>> | undefined;
    const historyRaw = history[activeId];
    const records: Measurement[] = Array.isArray(historyRaw) ? historyRaw : [];
    for (const param of PARAMS) {
      const setting = settings?.[param.key];
      if (!setting?.enabled || !Number.isInteger(setting.days) || setting.days < 1 || setting.days > 365 || !Number.isInteger(setting.remindBeforeDays) || setting.remindBeforeDays < 0 || setting.remindBeforeDays >= setting.days) continue;
      let latest: number | null = null;
      for (const record of records) {
        const value = record?.values?.[param.key];
        const time = new Date(record?.recordedAt || "").getTime();
        if (typeof value === "number" && Number.isFinite(value) && Number.isFinite(time) && time <= now && (latest === null || time > latest)) latest = time;
      }
      const dueAt = latest === null ? null : latest + setting.days * DAY;
      const kind = dueAt === null ? "missing" : now > dueAt ? "overdue" : now >= dueAt - setting.remindBeforeDays * DAY ? "soon" : null;
      if (!kind) continue;
      due.push({ id: `measurement-${activeId}-${param.key}`, source: "measurement", sourceId: param.key, title: `${param.label} messen`, detail: dueAt === null ? "Noch keine Messung" : `Nächste Messung: ${new Date(dueAt).toLocaleDateString("de-DE")}`, kind });
    }
  }
  const order = { overdue: 0, today: 1, missing: 2, soon: 3, upcoming: 4, unscheduled: 5 };
  due.sort((a, b) => order[a.kind] - order[b.kind]);
  upcoming.sort((a, b) => a.detail.localeCompare(b.detail));
  return { due, upcoming, unscheduled, hiddenOtherAquariums: 0 };
}
const DOT: Record<DisplayTask["kind"], string> = {
  overdue: "bg-red-500", today: "bg-amber-500", soon: "bg-amber-500", upcoming: "bg-slate-400", unscheduled: "bg-slate-400", missing: "bg-slate-400",
};
export function TasksList() {
  const [data, setData] = useState<{ due: DisplayTask[]; upcoming: DisplayTask[]; unscheduled: DisplayTask[]; hiddenOtherAquariums: number }>({ due: [], upcoming: [], unscheduled: [], hiddenOtherAquariums: 0 });
  const [error, setError] = useState(false);
  const [actionError, setActionError] = useState("");
  const refresh = useCallback(() => {
    try { setData(getTasks()); setError(false); } catch { setError(true); }
  }, []);
  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("thaloro:aquarium-selected", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("thaloro:aquarium-selected", refresh);
    };
  }, [refresh]);
  function completeTask(task: DisplayTask) {
    if (task.source === "measurement") return;
    try {
        const raw: unknown = JSON.parse(localStorage.getItem("thaloro-managed-tasks-v1") || "[]");
        if (!Array.isArray(raw)) throw new Error("Ungültige Aufgabenliste");
        const next = raw.map((entry: ManagedTask) => {
          if (entry.id !== task.sourceId || entry.completed) return entry;
          if (entry.repeatDays > 0 && entry.dueDate) {
            const date = new Date(entry.dueDate + "T12:00:00");
            if (!Number.isNaN(date.getTime())) {
              const today = new Date(); today.setHours(12, 0, 0, 0);
              do { date.setDate(date.getDate() + entry.repeatDays); } while (date < today);
              return { ...entry, dueDate: localDate(date), lastCompletedAt: new Date().toISOString(), completed: false };
            }
          }
          return { ...entry, completed: true };
        });
        localStorage.setItem("thaloro-managed-tasks-v1", JSON.stringify(next));
      setActionError("");
      refresh();
    } catch { setActionError("Aufgabe konnte nicht gespeichert werden."); }
  }
  const row = (task: DisplayTask) => (
    <li key={task.id} className="flex items-start gap-3 rounded-xl border border-slate-100 p-3">
      <span aria-hidden="true" className={`mt-1 h-3 w-3 shrink-0 rounded-full ${DOT[task.kind]}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[#1C2B2A]">{task.title}</p>
        <p className="mt-1 text-xs text-[#5E706E]">{task.detail}</p>
      </div>
      {task.source !== "measurement" && <button type="button" onClick={() => completeTask(task)} className="shrink-0 rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800">Erledigt</button>}
    </li>
  );
  return (
    <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold text-[#1C2B2A]">Aufgaben</h2>
        <Link href="/tasks" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#1C2B2A] hover:bg-slate-50">Alle Aufgaben anzeigen</Link>
      </div>
      {actionError && <p role="alert" className="mb-3 text-sm text-red-700">{actionError}</p>}
      {error ? <p role="alert" className="text-sm text-red-700">Aufgaben konnten nicht geladen werden.</p> : <>
        <div className="mb-5">
          <h3 className="mb-3 text-sm font-medium uppercase tracking-wide text-[#5E706E]">Fällig und bald fällig</h3>
          {data.due.length ? <ul className="space-y-2">{data.due.map(row)}</ul> : <p className="text-sm text-[#5E706E]">Keine fälligen Aufgaben oder Messungen.</p>}
        </div>
        <div className="mb-5">
          <h3 className="mb-3 text-sm font-medium uppercase tracking-wide text-[#5E706E]">Demnächst</h3>
          {data.upcoming.length ? <ul className="space-y-2">{data.upcoming.slice(0, 5).map(row)}</ul> : <p className="text-sm text-[#5E706E]">Keine weiteren offenen Aufgaben.</p>}
        </div>
        <div>
          <h3 className="mb-3 text-sm font-medium uppercase tracking-wide text-[#5E706E]">Ohne Termin</h3>
          {data.unscheduled.length ? <ul className="space-y-2">{data.unscheduled.map(row)}</ul> : <p className="text-sm text-[#5E706E]">Keine Aufgaben ohne Termin.</p>}
        </div>
      </>}
    </section>
  );
}
