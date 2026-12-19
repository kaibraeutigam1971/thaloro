"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Aquarium = { id: string; name: string; type: string; volume: number; started: string };
const KEY = "thaloro-aquariums-v1";
const initial: Aquarium[] = [{ id: "wohnzimmer", name: "Wohnzimmer", type: "Süßwasser", volume: 55, started: "2026-11-07" }];
const blank = { name: "", type: "Süßwasser", volume: "", started: "" };

export default function AquariumsPage() {
  const [items, setItems] = useState<Aquarium[]>([]);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved !== null) {
        const parsed: unknown = JSON.parse(saved);
        setItems(Array.isArray(parsed) ? parsed.filter((x): x is Aquarium => Boolean(x && typeof x === "object" && typeof x.id === "string" && typeof x.name === "string" && typeof x.volume === "number" && typeof x.type === "string" && typeof x.started === "string")) : initial);
      } else setItems(initial);
    } catch { setItems(initial); setError("Gespeicherte Daten konnten nicht gelesen werden."); }
    setReady(true);
  }, []);
  function persist(next: Aquarium[]) {
    try { localStorage.setItem(KEY, JSON.stringify(next)); setItems(next); setError(""); }
    catch { setError("Speichern fehlgeschlagen. Bitte Browserspeicher prüfen."); }
  }
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = form.name.trim();
    const volume = Number(form.volume);
    if (!name || !form.volume || !Number.isFinite(volume) || volume <= 0 || volume > 100000) { setError("Bitte Namen und ein gültiges Volumen eingeben."); return; }
    const data = { name, type: form.type, volume, started: form.started };
    persist(editing ? items.map(x => x.id === editing ? { ...x, ...data } : x) : [...items, { id: crypto.randomUUID(), ...data }]);
    setEditing(null); setForm(blank);
  }
  function edit(x: Aquarium) { setEditing(x.id); setForm({ name: x.name, type: x.type, volume: String(x.volume), started: x.started }); setError(""); }
  function remove(x: Aquarium) { if (window.confirm(`Aquarium „${x.name}“ wirklich löschen?`)) { persist(items.filter(a => a.id !== x.id)); if (editing === x.id) { setEditing(null); setForm(blank); } } }
  return <main className="mx-auto max-w-5xl px-4 py-8 text-slate-800 dark:text-slate-100">
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-widest text-teal-600 dark:text-teal-400">Thaloro</p><h1 className="text-3xl font-bold">Meine Aquarien</h1><p className="mt-2 text-slate-500 dark:text-slate-400">Aquarienprofile anlegen und verwalten</p></div><Link href="/" className="rounded-xl border border-slate-300 px-4 py-2 hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800">← Zurück zu Heute</Link></div>
    <div className="grid gap-6 md:grid-cols-5"><section className="space-y-3 md:col-span-3" aria-label="Aquarienliste">{!ready ? <p>Lade Aquarien …</p> : items.length === 0 ? <p className="rounded-2xl border p-6">Noch keine Aquarien vorhanden.</p> : items.map(x => <article key={x.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-semibold">🐠 {x.name}</h2><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{x.type} · {x.volume} Liter</p><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Eingerichtet: {x.started || "Nicht angegeben"}</p></div><div className="flex gap-2"><button type="button" onClick={() => edit(x)} className="rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white hover:bg-teal-700">Bearbeiten</button><button type="button" onClick={() => remove(x)} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-slate-800">Löschen</button></div></div></article>)}</section>
    <section className="self-start rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 md:col-span-2"><h2 className="mb-4 text-xl font-semibold">{editing ? "Aquarium bearbeiten" : "Neues Aquarium"}</h2><form onSubmit={save} className="space-y-4"><label className="block text-sm font-medium">Name<input required maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent p-2 dark:border-slate-600" placeholder="z. B. Riff" /></label><label className="block text-sm font-medium">Typ<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-slate-900 dark:border-slate-600"><option>Süßwasser</option><option>Meerwasser</option><option>Brackwasser</option></select></label><label className="block text-sm font-medium">Volumen (Liter)<input required type="number" min="0.1" max="100000" step="any" value={form.volume} onChange={e => setForm({ ...form, volume: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent p-2 dark:border-slate-600" /></label><label className="block text-sm font-medium">Einrichtungsdatum<input type="date" value={form.started} onChange={e => setForm({ ...form, started: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent p-2 dark:border-slate-600" /></label>{error && <p role="alert" className="text-sm text-red-600">{error}</p>}<button disabled={!ready} type="submit" className="w-full rounded-xl bg-teal-600 px-4 py-3 font-semibold text-white hover:bg-teal-700 disabled:opacity-50">{editing ? "Änderungen speichern" : "Aquarium hinzufügen"}</button>{editing && <button type="button" onClick={() => { setEditing(null); setForm(blank); setError(""); }} className="w-full rounded-xl border px-4 py-2">Abbrechen</button>}</form></section></div>
  </main>;
}
