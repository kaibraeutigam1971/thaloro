"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { tasks } from "../../lib/data/tasks";

type ManagedTask = { id: string; title: string; aquariumId: string; dueDate: string; repeatDays: number; completed: boolean; lastCompletedAt?: string };
const MANAGED_KEY = "thaloro-managed-tasks-v1";
type Parameter = "temperature" | "nitrate" | "ph" | "kh" | "gh" | "nitrite" | "phosphate" | "ammonium" | "iron" | "potassium";
type Interval = { enabled: boolean; days: number; remindBeforeDays: number };
type Aquarium = { id: string; name: string };
type Measurement = { recordedAt?: string; values?: Partial<Record<Parameter, number>> };
type Reminder = { id: string; aquariumId: string; aquarium: string; parameter: string; due: number; level: "soon" | "overdue" | "missing" };
const PARAMETERS: { key: Parameter; label: string }[] = [
  { key: "temperature", label: "Temperatur" }, { key: "nitrate", label: "Nitrat (NO₃)" },
  { key: "ph", label: "pH" }, { key: "kh", label: "KH" },
  { key: "gh", label: "GH" }, { key: "nitrite", label: "Nitrit (NO₂)" },
  { key: "phosphate", label: "Phosphat (PO₄)" }, { key: "ammonium", label: "Ammonium (NH₄)" },
  { key: "iron", label: "Eisen (Fe)" }, { key: "potassium", label: "Kalium (K)" },
];
const DAY = 86400000;
const TASK_COMPLETION_KEY = "thaloro-task-completions-v1";
function readMap(key: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(localStorage.getItem(key) || "{}");
  return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {};
}
function collectReminders(now: number): Reminder[] {
  const aquariumsRaw: unknown = JSON.parse(localStorage.getItem("thaloro-aquariums-v1") || "[]");
  const aquariums: Aquarium[] = Array.isArray(aquariumsRaw) ? aquariumsRaw.filter((a): a is Aquarium =>
    Boolean(a && typeof a.id === "string" && typeof a.name === "string")) : [];
  const intervals = readMap("thaloro-water-intervals-v1");
  const histories = readMap("thaloro-water-history-v1");
  const reminders: Reminder[] = [];
  for (const aquarium of aquariums) {
    const settings = intervals[aquarium.id] as Partial<Record<Parameter, Interval>> | undefined;
    const historyRaw = histories[aquarium.id];
    const history = Array.isArray(historyRaw) ? historyRaw as Measurement[] : [];
    for (const parameter of PARAMETERS) {
      const setting = settings?.[parameter.key];
      if (!setting?.enabled || !Number.isInteger(setting.days) || setting.days < 1 || setting.days > 365 ||
          !Number.isInteger(setting.remindBeforeDays) || setting.remindBeforeDays < 0 || setting.remindBeforeDays >= setting.days) continue;
      let latest: number | null = null;
      for (const record of history) {
        const value = record?.values?.[parameter.key];
        const time = new Date(record?.recordedAt || "").getTime();
        if (typeof value === "number" && Number.isFinite(value) && Number.isFinite(time) && time <= now && (latest === null || time > latest)) latest = time;
      }
      if (latest === null) {
        reminders.push({ id: `${aquarium.id}-${parameter.key}`, aquariumId: aquarium.id, aquarium: aquarium.name, parameter: parameter.label, due: 0, level: "missing" });
        continue;
      }
      const due = latest + setting.days * DAY;
      const level = now > due ? "overdue" : now >= due - setting.remindBeforeDays * DAY ? "soon" : null;
      if (level) reminders.push({ id: `${aquarium.id}-${parameter.key}`, aquariumId: aquarium.id, aquarium: aquarium.name, parameter: parameter.label, due, level });
    }
  }
  const order = { overdue: 0, missing: 1, soon: 2 };
  return reminders.sort((a, b) => order[a.level] - order[b.level] || a.due - b.due);
}

  type DueStatus = "overdue" | "today" | "planned" | "done" | "unscheduled";
  function dueStatus(task: ManagedTask, today: string): DueStatus {
    if (task.completed) return "done";
    if (!task.dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)) return "unscheduled";
    if (task.dueDate < today) return "overdue";
    if (task.dueDate === today) return "today";
    return "planned";
  }
  const DUE_STYLES: Record<DueStatus, { label: string; badge: string; border: string }> = {
    overdue: { label: "Überfällig", badge: "bg-red-50 text-red-800 border-red-200", border: "border-red-200" },
    today: { label: "Heute fällig", badge: "bg-amber-50 text-amber-800 border-amber-200", border: "border-amber-200" },
    planned: { label: "Geplant", badge: "bg-emerald-50 text-emerald-800 border-emerald-200", border: "border-slate-200" },
    done: { label: "Erledigt", badge: "bg-teal-50 text-teal-800 border-teal-200", border: "border-slate-200" },
    unscheduled: { label: "Ohne Termin", badge: "bg-slate-50 text-slate-700 border-slate-200", border: "border-slate-200" },
  };
  function localToday(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }
export default function TasksPage() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [error, setError] = useState(false);
  const [completedIds, setCompletedIds] = useState<number[]>([]);
  const [taskStorageError, setTaskStorageError] = useState("");
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(TASK_COMPLETION_KEY) || "[]");
      if (Array.isArray(saved)) setCompletedIds(saved.filter((id): id is number => typeof id === "number"));
    } catch { setTaskStorageError("Gespeicherte Aufgabenstände konnten nicht geladen werden."); }
  }, []);
  function toggleTask(id: number) {
    const next = completedIds.includes(id) ? completedIds.filter(item => item !== id) : [...completedIds, id];
    try {
      localStorage.setItem(TASK_COMPLETION_KEY, JSON.stringify(next));
      setCompletedIds(next);
      setTaskStorageError("");
    } catch { setTaskStorageError("Aufgabenstatus konnte nicht gespeichert werden."); }
  }
  const [today, setToday] = useState("");
  useEffect(() => {
    const refresh = () => setToday(localToday(new Date()));
    refresh();
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, []);
  const [managed, setManaged] = useState<ManagedTask[]>([]);
  const [aquariums, setAquariums] = useState<Aquarium[]>([]);
    const [filterAquarium, setFilterAquarium] = useState(""); // Immer mit „Alle Aquarien“ starten.
  const [editing, setEditing] = useState<string | null>(null);
    const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [aquariumId, setAquariumId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [repeatDays, setRepeatDays] = useState(0);
  const [manageError, setManageError] = useState("");
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(MANAGED_KEY) || "[]");
      if (Array.isArray(saved)) setManaged(saved.filter((t): t is ManagedTask => Boolean(t && typeof t.id === "string" && typeof t.title === "string" && typeof t.completed === "boolean")));
      const aq = JSON.parse(localStorage.getItem("thaloro-aquariums-v1") || "[]");
      if (Array.isArray(aq)) setAquariums(aq.filter((a): a is Aquarium => Boolean(a && typeof a.id === "string" && typeof a.name === "string")));
    } catch { setManageError("Gespeicherte Aufgaben konnten nicht geladen werden."); }
  }, []);
  function persist(next: ManagedTask[]) {
    try { localStorage.setItem(MANAGED_KEY, JSON.stringify(next)); setManaged(next); setManageError(""); return true; }
    catch { setManageError("Aufgaben konnten nicht gespeichert werden."); return false; }
  }
  function resetForm() { setEditing(null); setTitle(""); setAquariumId(""); setDueDate(""); setRepeatDays(0); setFormOpen(false); setManageError(""); }
  function saveManaged(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim() || title.trim().length > 150 || !Number.isInteger(repeatDays) || repeatDays < 0 || repeatDays > 365 || (repeatDays > 0 && !dueDate)) {
      setManageError("Bitte Titel, gültigen Wiederholungsabstand und bei Wiederholung ein Fälligkeitsdatum angeben."); return;
    }
    if (aquariumId && !aquariums.some(a => a.id === aquariumId)) { setManageError("Aquarium nicht gefunden."); return; }
    const existing = managed.find(t => t.id === editing);
    const entry: ManagedTask = { id: editing || crypto.randomUUID(), title: title.trim(), aquariumId, dueDate, repeatDays, completed: existing?.completed ?? false, lastCompletedAt: existing?.lastCompletedAt };
    if (persist(editing ? managed.map(t => t.id === editing ? entry : t) : [...managed, entry])) resetForm();
  }
  function editManaged(t: ManagedTask) { setFormOpen(true); setManageError(""); setEditing(t.id); setTitle(t.title); setAquariumId(t.aquariumId); setDueDate(t.dueDate); setRepeatDays(t.repeatDays); }
  function toggleManaged(t: ManagedTask) {
    if (!t.completed && t.repeatDays > 0 && t.dueDate) {
      const date = new Date(t.dueDate + "T12:00:00");
      if (!Number.isNaN(date.getTime())) {
        const today = new Date(); today.setHours(12, 0, 0, 0);
        do { date.setDate(date.getDate() + t.repeatDays); } while (date < today);
        persist(managed.map(x => x.id === t.id ? { ...x, dueDate: `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`, lastCompletedAt: new Date().toISOString(), completed: false } : x));
        return;
      }
    }
    persist(managed.map(x => x.id === t.id ? { ...x, completed: !x.completed } : x));
  }
  function removeManaged(t: ManagedTask) { if (window.confirm(`Aufgabe „${t.title}“ wirklich löschen?`)) { persist(managed.filter(x => x.id !== t.id)); if (editing === t.id) resetForm(); } }
  const [preview, setPreview] = useState<"off" | "soon" | "overdue">("off");
  const [previewOpen, setPreviewOpen] = useState(false);
  const refresh = useCallback(() => {
    try { setReminders(collectReminders(Date.now())); setError(false); }
    catch { setError(true); }
  }, []);
  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); window.removeEventListener("storage", refresh); };
  }, [refresh]);
  const filteredManaged = managed.filter(t => !filterAquarium || !t.aquariumId || t.aquariumId === filterAquarium);
  const filteredReminders = reminders.filter(r => !filterAquarium || r.aquariumId === filterAquarium);
  return (
    <main className="min-h-screen bg-[#F4F7F6] p-4">
      <div className="mx-auto max-w-md">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Image src="/Thaloro-Logo.png" alt="Thaloro-Logo" width={72} height={48} className="h-12 w-auto object-contain" priority />
            <h1 className="text-3xl font-semibold text-[#1C2B2A]">Aufgaben</h1>
          </div>
          <Link href="/" className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#1C2B2A] hover:bg-slate-50">← Zurück zu Heute</Link>
        </header>
        <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="mb-3 text-sm font-semibold text-[#1C2B2A]">Aufgaben nach Aquarium filtern</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Aufgaben nach Aquarium filtern">
              {[{ id: "", name: "Alle Aquarien" }, ...aquariums].map(a => (
                <button key={a.id || "all"} type="button" aria-pressed={filterAquarium === a.id}
                  onClick={() => setFilterAquarium(a.id)}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${filterAquarium === a.id ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-[#1C2B2A] hover:bg-slate-50"}`}>
                  {a.name}
                </button>
              ))}
            </div>
        </div>
          <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-[#1C2B2A]">Eigene Aufgaben</h2>
            {manageError && <p role="alert" className="mb-3 text-sm text-red-700">{manageError}</p>}
            {managed.length === 0 ? <p className="mb-4 text-sm text-slate-600">Noch keine eigenen Aufgaben angelegt.</p> : (
              <ul className="mb-5 space-y-3">{filteredManaged.map(t => {
                  const status = today ? dueStatus(t, today) : "unscheduled";
                  const appearance = DUE_STYLES[status];
                  return (
                  <li key={t.id} className={`rounded-xl border p-3 ${appearance.border}`}>
                                      <div className="min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`min-w-0 text-base font-semibold leading-6 text-[#1C2B2A] ${t.completed ? "line-through text-slate-500" : ""}`}>{t.title}</p>
                        {status !== "planned" && status !== "unscheduled" && (
                          <span className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-1 text-xs font-semibold ${appearance.badge}`}>{appearance.label}</span>
                        )}
                      </div>
                      <p className="mt-1 text-sm leading-5 font-medium text-slate-700">
                        {aquariums.find(a => a.id === t.aquariumId)?.name || "Alle Aquarien"}
                        {t.dueDate ? ` · Fällig: ${new Date(t.dueDate + "T12:00:00").toLocaleDateString("de-DE")}` : ""}
                        {t.repeatDays ? ` · Alle ${t.repeatDays} Tage` : ""}
                      </p>
                    </div>
<div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <button type="button" onClick={() => toggleManaged(t)} className="rounded-md bg-emerald-600 px-3 py-1.5 font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">{t.completed ? "Wieder öffnen" : "✓ Erledigt"}</button>
                    <button type="button" onClick={() => editManaged(t)} className="rounded-md border border-teal-200 bg-teal-50 px-2 py-1 font-medium text-teal-800 transition-colors hover:bg-teal-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">Bearbeiten</button>
                    <button type="button" onClick={() => removeManaged(t)} className="rounded-md border border-red-200 bg-red-50 px-2 py-1 font-medium text-red-700 transition-colors hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700">Löschen</button>
                  </div>
                  </li>
                  );
                })}</ul>
            )}
            <>{!formOpen && <button type="button" onClick={() => { resetForm(); setFormOpen(true); }} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 text-left text-sm font-medium text-[#1C2B2A] shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"><span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-base font-bold leading-none text-white">+</span><span>Neue Aufgabe hinzufügen</span></button>}{formOpen && <form onSubmit={saveManaged} className="space-y-3 rounded-xl bg-[#F4F7F6] p-4">
              <h3 className="font-semibold text-[#1C2B2A]">{editing ? "Aufgabe bearbeiten" : "Neue Aufgabe"}</h3>
              <label className="block text-sm text-[#1C2B2A]">Bezeichnung<input required maxLength={150} value={title} onChange={e => setTitle(e.target.value)} placeholder="z. B. Filter reinigen" className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2" /></label>
              <label className="block text-sm text-[#1C2B2A]">Aquarium<select value={aquariumId} onChange={e => setAquariumId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2"><option value="">Alle Aquarien</option>{aquariums.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
              <label className="block text-sm text-[#1C2B2A]">Fällig am<input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2" /></label>
              <label className="block text-sm text-[#1C2B2A]">Wiederholung (Tage, 0 = einmalig)<input type="number" min="0" max="365" step="1" value={repeatDays} onChange={e => setRepeatDays(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2" /></label>
              <div className="flex gap-2"><button type="submit" className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">{editing ? "Änderungen speichern" : "Aufgabe hinzufügen"}</button><button type="button" onClick={resetForm} className="rounded-lg bg-slate-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700">Abbrechen</button></div>
              <p className="text-xs text-slate-600">Wiederkehrende Aufgaben springen beim Erledigen zum nächsten Termin. Einmalige Aufgaben bleiben abhakbar.</p>
            </form>}</>
          </section>
        <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[#1C2B2A]">Anstehende Wassermessungen</h2>
            <Link href="/water-intervals" className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#1C2B2A] shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">Intervalle einstellen</Link>
          </div>
          <div className="mb-4">
            <button type="button" aria-expanded={previewOpen} aria-controls="task-preview-panel"
              onClick={() => { if (previewOpen) setPreview("off"); setPreviewOpen(!previewOpen); }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#1C2B2A] shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
              {previewOpen ? "Testmodus ausblenden" : "Testmodus anzeigen"}
            </button>
            {previewOpen && <div id="task-preview-panel" className="mt-3 rounded-xl border border-dashed border-teal-200 bg-[#F4F7F6] p-3">
            <label htmlFor="task-reminder-preview" className="mb-2 block text-xs font-semibold text-[#1C2B2A]">Testmodus (nur Vorschau)</label>
            <select id="task-reminder-preview" value={preview} onChange={e => setPreview(e.target.value as "off" | "soon" | "overdue")}
              className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-[#1C2B2A]">
              <option value="off">Aus – echte Erinnerungen</option>
              <option value="soon">Gelb – bald fällig</option>
              <option value="overdue">Rot – überfällig</option>
            </select>
            {preview !== "off" && (!filterAquarium || aquariums.find(a => a.id === filterAquarium)?.name === "Testaquarium") && (
              <div className={`mt-3 rounded-lg border-l-4 p-3 text-sm ${preview === "soon" ? "border-amber-500 bg-amber-50" : "border-red-500 bg-red-50"}`}>
                <p className="font-semibold text-[#1C2B2A]">Simulation – keine echte Aufgabe</p>
                <p className="mt-1 text-[#1C2B2A]">Nitrat (NO₃) messen · Testaquarium (Beispiel)</p>
                <p className={preview === "soon" ? "mt-1 text-amber-800" : "mt-1 text-red-700"}>
                  {preview === "soon" ? "Bald fällig: Die Vorwarnzeit ist erreicht." : "Überfällig: Der Messtermin wurde überschritten."}
                </p>
                <Link href="/water-values" className="mt-2 inline-block font-semibold text-teal-700 underline">Wasserwerte erfassen (Link testen)</Link>
                <button type="button" onClick={() => { setPreview("off"); setPreviewOpen(false); }} className="ml-3 mt-2 text-teal-700 underline">Testmodus beenden</button>
              </div>
            )}
            <p className="mt-2 text-xs text-slate-600">Nur eine Vorschau. Gespeicherte Aufgaben, Messwerte, Historie und Intervalle bleiben unverändert. Beim Neuladen ist der Testmodus aus.</p>
          </div>}
          </div>
          {error ? <p role="alert" className="text-sm text-red-700">Mess-Erinnerungen konnten nicht geladen werden.</p> : filteredReminders.length === 0 ? (
            <p className="text-sm text-slate-600">Aktuell keine bald fälligen oder überfälligen Wassermessungen.</p>
          ) : <ul className="space-y-3">{filteredReminders.map(item => (
            <li key={item.id} className={`rounded-xl border-l-4 p-3 ${item.level === "overdue" ? "border-red-500 bg-red-50" : item.level === "soon" ? "border-amber-500 bg-amber-50" : "border-slate-400 bg-slate-50"}`}>
              <p className="font-medium text-[#1C2B2A]">{item.parameter} messen</p>
              <p className="mt-1 text-sm text-slate-700">Aquarium: {item.aquarium}</p>
              <p className={`mt-1 text-sm ${item.level === "overdue" ? "text-red-700" : item.level === "soon" ? "text-amber-800" : "text-slate-700"}`}>
                {item.level === "missing" ? "Noch keine Messung vorhanden" : `${item.level === "overdue" ? "Überfällig seit" : "Bald fällig am"} ${new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" }).format(new Date(item.due))}`}
              </p>
              <Link href="/water-values" className="mt-2 inline-block text-sm font-semibold text-teal-700 underline">Wasserwerte erfassen</Link>
            </li>
          ))}</ul>}
          <p className="mt-4 text-xs text-slate-500">Diese Hinweise werden automatisch berechnet und nicht als zusätzliche Aufgaben gespeichert.</p>
        </section>
      </div>
    </main>
  );
}
