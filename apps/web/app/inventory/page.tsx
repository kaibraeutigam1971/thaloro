// TODO:
// Inventar nach Kategorien filterbar machen
// (Dünger, Futter, Zusatz, Medikament, Material)

"use client";

import { useEffect, useState } from "react";
import { inventory as defaultInventory } from "../../lib/data/inventory";

type InventoryItem = (typeof defaultInventory)[number];

export default function InventoryPage() {
const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    if (typeof window === "undefined") {
      return defaultInventory;
    }

const savedInventory = localStorage.getItem("thaloro_inventory");

    if (savedInventory) {
      try {
const parsedInventory = JSON.parse(savedInventory);

        if (Array.isArray(parsedInventory)) {
          return parsedInventory.map((item) => {
const defaultItem = defaultInventory.find(
              (defaultEntry) => defaultEntry.id === item.id
            );

            return {
              ...defaultItem,
              ...item,
              maxAmount:
                item.maxAmount > 0
                  ? item.maxAmount
                  : defaultItem?.maxAmount || 1,
              orderPending:
                item.orderPending ?? false,
            };
          });
        }
      } catch {
        return defaultInventory;
      }
    }

    return defaultInventory;
  });

const [newName, setNewName] = useState("");
const [newUnit, setNewUnit] = useState("ml");
const [newMaxAmount, setNewMaxAmount] = useState("");
const [showAddForm, setShowAddForm] = useState(false);

const [expandedItems, setExpandedItems] = useState<number[]>([]);

  useEffect(() => {
    localStorage.setItem(
      "thaloro_inventory",
      JSON.stringify(inventory)
    );
  }, [inventory]);

const updateAmount = (
    id: number,
    change: number
  ) => {
    if (!Number.isFinite(change)) return;

    setInventory((currentInventory) =>
      currentInventory.map((item) =>
        item.id === id
          ? {
              ...item,
              amount: Math.max(
                0,
                item.amount + change
              ),
            }
          : item
      )
    );
  };

const toggleOrder = (id: number) => {
    setInventory((currentInventory) =>
      currentInventory.map((item) =>
        item.id === id
          ? {
              ...item,
              orderPending: !item.orderPending,
            }
          : item
      )
    );
  };

const addItem = () => {
    if (!newName.trim()) return;
  
    const maxAmount = Number(newMaxAmount);
  
    if (!Number.isFinite(maxAmount) || maxAmount <= 0) {
      return;
    }
  
const newItem: InventoryItem = {
      id: Date.now(),
      name: newName,
      amount: maxAmount,
      maxAmount,
      unit: newUnit,
      category: newCategory,
      orderPending: false,
    };
  
    setInventory((current) => [
      ...current,
      newItem,
    ]);
  
    setNewName("");
    setNewUnit("ml");
    setNewMaxAmount("");
    setShowAddForm(false);
  };

const deleteItem = (id: number) => {
const confirmed = window.confirm(
      "Artikel wirklich löschen?"
    );
  
    if (!confirmed) {
      return;
    }
  
    setInventory((currentInventory) =>
      currentInventory.filter(
        (item) => item.id !== id
      )
    );
  };

const toggleExpanded = (id: number) => {
    setExpandedItems((current) =>
      current.includes(id)
        ? current.filter(
            (itemId) => itemId !== id
          )
        : [...current, id]
    );
  };

const [newCategory, setNewCategory] = useState("Dünger");

const [selectedCategory, setSelectedCategory] =
  useState("Alle");

const resetInventory = () => {
    localStorage.removeItem("thaloro_inventory");
    setInventory(defaultInventory);
  };

const getInputAmount = (id: number) => {
    const input = document.getElementById(
      `amount-${id}`
    ) as HTMLInputElement | null;

    const amount = Number(input?.value);

    if (!Number.isFinite(amount) || amount <= 0) {
      return 0;
    }

    return amount;
  };

const filteredInventory =
  selectedCategory === "Alle"
    ? inventory
    : inventory.filter(
        (item) =>
          item.category === selectedCategory
      );

      const categoryCounts = {
        Alle: inventory.length,
        Dünger: inventory.filter(
          (item) => item.category === "Dünger"
        ).length,
        Futter: inventory.filter(
          (item) => item.category === "Futter"
        ).length,
        Zusatz: inventory.filter(
          (item) => item.category === "Zusatz"
        ).length,
        Medikament: inventory.filter(
          (item) => item.category === "Medikament"
        ).length,
        Verbrauchsmaterial: inventory.filter(
          (item) =>
            item.category === "Verbrauchsmaterial"
        ).length,
        Sonstiges: inventory.filter(
          (item) => item.category === "Sonstiges"
        ).length,
      };


return (
    <main className="min-h-screen bg-[#F4F7F6] p-4">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-semibold text-[#1C2B2A]">
  Inventar
  </h1>

          <button
            onClick={resetInventory}
            className="rounded-lg bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-800"
          >
            Reset
          </button>
        </div>

        <div className="mb-6">
  {!showAddForm ? (
   <button
   onClick={() => setShowAddForm(true)}
   className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:bg-slate-50"
 >
   <span className="flex items-center gap-3 text-lg font-medium text-[#1C2B2A]">
     <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-lg font-bold text-white">
       +
     </span>
     Neuen Artikel aufnehmen
   </span>
 </button>
  ) : (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center gap-3 text-lg font-medium text-[#1C2B2A]">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-base font-bold text-white">
      +
    </span> 
    Artikel hinzufügen
      </div>

      <input
        type="text"
        placeholder="Artikelname"
        value={newName}
        onChange={(e) =>
          setNewName(e.target.value)
        }
       className="mb-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-[#1C2B2A] placeholder:text-slate-500"
      />

<select
  value={newCategory}
  onChange={(e) =>
    setNewCategory(e.target.value)
  }
  className="mb-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-[#1C2B2A]"
>
  <option value="Dünger">🌿 Dünger</option>
  <option value="Futter">🥫 Futter</option>
  <option value="Zusatz">🧪 Zusatz</option>
  <option value="Medikament">💊 Medikament</option>
  <option value="Verbrauchsmaterial">
    🧽 Verbrauch
  </option>
  <option value="Sonstiges">📦 Sonstiges</option>
</select>

      <select
        value={newUnit}
        onChange={(e) =>
          setNewUnit(e.target.value)
        }
        className="mb-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-[#1C2B2A]"
      >
        <option value="ml">ml</option>
        <option value="g">g</option>
        <option value="Stück">Stück</option>
      </select>

      <input
        type="number"
        placeholder="Maximalbestand"
        value={newMaxAmount}
        onChange={(e) =>
          setNewMaxAmount(e.target.value)
        }
  className="mb-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-[#1C2B2A] placeholder:text-slate-500"
      />

      <div className="flex gap-2">
        <button
          onClick={addItem}
          className="flex-1 rounded-xl bg-emerald-500 px-3 py-2 text-white hover:bg-emerald-600"
        >
          Artikel anlegen
        </button>

        <button
          onClick={() =>
            setShowAddForm(false)
          }
          className="flex-1 rounded-xl bg-slate-500 px-3 py-2 text-white hover:bg-slate-600"
        >
          Abbrechen
        </button>
      </div>
    </div>
  )}

  </div>

  <div className="mb-6">
  <div className="grid grid-cols-2 gap-2">

    <button
      onClick={() => setSelectedCategory("Alle")}
      className={`rounded-xl px-3 py-3 text-sm font-medium transition ${
        selectedCategory === "Alle"
          ? "border-2 border-slate-800 bg-white text-slate-900 shadow-sm"
          : categoryCounts.Alle === 0
          ? "border border-slate-100 bg-slate-50 text-slate-400"
          : "border border-slate-200 bg-white text-slate-600"
      }`}
    >
      📋 Alle ({categoryCounts.Alle})
    </button>

    <button
      onClick={() => setSelectedCategory("Dünger")}
      className={`rounded-xl px-3 py-3 text-sm font-medium transition ${
        selectedCategory === "Dünger"
          ? "border-2 border-slate-800 bg-white text-slate-900 shadow-sm"
          : categoryCounts.Dünger === 0
          ? "border border-slate-100 bg-slate-50 text-slate-400"
          : "border border-slate-200 bg-white text-slate-600"
      }`}
    >
      🌿 Dünger ({categoryCounts.Dünger})
    </button>

    <button
      onClick={() => setSelectedCategory("Futter")}
      className={`rounded-xl px-3 py-3 text-sm font-medium transition ${
        selectedCategory === "Futter"
          ? "border-2 border-slate-800 bg-white text-slate-900 shadow-sm"
          : categoryCounts.Futter === 0
          ? "border border-slate-100 bg-slate-50 text-slate-400"
          : "border border-slate-200 bg-white text-slate-600"
      }`}
    >
      🥫 Futter ({categoryCounts.Futter})
    </button>

    <button
      onClick={() => setSelectedCategory("Zusatz")}
      className={`rounded-xl px-3 py-3 text-sm font-medium transition ${
        selectedCategory === "Zusatz"
          ? "border-2 border-slate-800 bg-white text-slate-900 shadow-sm"
          : categoryCounts.Zusatz === 0
          ? "border border-slate-100 bg-slate-50 text-slate-400"
          : "border border-slate-200 bg-white text-slate-600"
      }`}
    >
      🧪 Zusatz ({categoryCounts.Zusatz})
    </button>

    <button
      onClick={() => setSelectedCategory("Medikament")}
      className={`rounded-xl px-3 py-3 text-sm font-medium transition ${
        selectedCategory === "Medikament"
          ? "border-2 border-slate-800 bg-white text-slate-900 shadow-sm"
          : categoryCounts.Medikament === 0
          ? "border border-slate-100 bg-slate-50 text-slate-400"
          : "border border-slate-200 bg-white text-slate-600"
      }`}
    >
      💊 Medikament ({categoryCounts.Medikament})
    </button>

    <button
      onClick={() => setSelectedCategory("Verbrauchsmaterial")}
      className={`rounded-xl px-3 py-3 text-sm font-medium transition ${
        selectedCategory === "Verbrauchsmaterial"
          ? "border-2 border-slate-800 bg-white text-slate-900 shadow-sm"
          : categoryCounts.Verbrauchsmaterial === 0
          ? "border border-slate-100 bg-slate-50 text-slate-400"
          : "border border-slate-200 bg-white text-slate-600"
      }`}
    >
      🧽 Verbrauch ({categoryCounts.Verbrauchsmaterial})
    </button>



  </div>
</div>

  <div className="space-y-4">
  {filteredInventory.length === 0 ? (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <div className="mb-2 text-lg font-medium text-[#1C2B2A]">
        Dein Inventar ist noch leer.
      </div>
      <div className="text-sm text-slate-500">
      Lege deinen ersten Artikel an und
      behalte Bestände immer im Blick.
      </div>
    </div>
  ) : (
    filteredInventory.map((item) => {

const percentage = Math.round(
              (item.amount / item.maxAmount) * 100
            );

const barPercentage = Math.min(
              100,
              Math.max(0, percentage)
            );

const categoryIcon =
            item.category === "Dünger"
              ? "🌿"
              : item.category === "Futter"
              ? "🍽️"
              : item.category === "Zusatz"
              ? "🧪"
              : item.category === "Medikament"
              ? "💊"
              : item.category === "Verbrauchsmaterial"
              ? "🧽"
              : "📦";

            const autoExpanded =
  percentage <= 20 ||
  item.orderPending;

const isExpanded =
  autoExpanded ||
  expandedItems.includes(item.id);
            return (
<div
  key={item.id}
  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
>
  <div className="mb-2 flex items-center justify-between">
  <button
  onClick={() => toggleExpanded(item.id)}
  className="flex flex-col items-start text-left"
>
  <div className="flex items-center gap-2">
    <span className="text-sm text-slate-500">
      {isExpanded ? "▼" : "▶"}
    </span>

    <span className="text-lg font-medium text-[#1C2B2A]">
  {categoryIcon} {item.name}
</span>
  </div>


</button>

    <button
      onClick={() => deleteItem(item.id)}
      className="text-xl text-slate-400 hover:text-red-600"
      title="Artikel löschen"
    >
      🗑
    </button>
  </div>

  {!isExpanded && (
  <span 
    className={`ml-5 text-sm font-medium ${
      percentage <= 20
        ? "text-red-600"
        : percentage <= 30
        ? "text-amber-600"
        : "text-slate-500"
    }`}
  >
    {item.amount} {item.unit} ({percentage}%)
    {item.orderPending ? " • 📦 bestellt" : ""}
  </span>
)}

{isExpanded && (
  <>
    <div className="mb-2 text-sm font-medium text-slate-600">
      {item.amount} {item.unit} von{" "}
      {item.maxAmount} {item.unit} ({percentage}%)
    </div>

    <div className="mb-3">
  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
    <div
      className={`h-3 rounded-full transition-all ${
        percentage > 50
          ? "bg-emerald-500"
          : percentage > 20
          ? "bg-amber-500"
          : "bg-red-500"
      }`}
      style={{
        width: `${barPercentage}%`,
      }}
    />
  </div>
</div>

{percentage <= 20 ? (
  <div className="mb-3 rounded-lg bg-red-100 p-2 text-center text-sm font-medium text-red-800">
    Bestand kritisch
  </div>
) : percentage <= 50 ? (
  <div className="mb-3 rounded-lg bg-amber-100 p-2 text-center text-sm font-medium text-amber-800">
    Bestand sinkt
  </div>
) : null}

{(percentage <= 20 || item.orderPending) && (
  <>
    {item.orderPending && (
      <div className="mb-3 rounded-lg bg-blue-100 p-2 text-sm font-medium text-blue-800">
        📦 Bestellung offen
      </div>
    )}

    <button
      onClick={() => toggleOrder(item.id)}
      className={`mb-3 w-full rounded-xl px-3 py-2 text-white ${
        item.orderPending
          ? "bg-blue-700 hover:bg-blue-800"
          : "bg-slate-600 hover:bg-slate-700"
      }`}
    >
      {item.orderPending
        ? "✓ Bestellung angelegt"
        : "📦 Bestellung erstellen"}
    </button>
  </>
)}

<label
  htmlFor={`amount-${item.id}`}
  className="mb-2 block text-sm font-medium text-slate-700"
>
  Aktion:
</label>

<input
  type="number"
  min="1"
  step="any"
  defaultValue="10"
  id={`amount-${item.id}`}
  className="
    mb-3
    w-full
    rounded-xl
    border
    border-slate-300
    bg-slate-50
    px-3
    py-3
    text-center
    text-lg
    font-semibold
    text-[#1C2B2A]
    outline-none
    focus:border-emerald-500
  "
/>

<div className="flex gap-2">
  <button
    onClick={() => {
      const amount = getInputAmount(item.id);

      if (amount > 0) {
        updateAmount(item.id, -amount);
      }
    }}
    className="flex-1 rounded-xl bg-blue-500 px-3 py-2 text-white hover:bg-blue-600"
  >
    Verbraucht
  </button>

  <button
    onClick={() => {
      const amount = getInputAmount(item.id);

      if (amount > 0) {
        updateAmount(item.id, amount);
      }
    }}
    className="flex-1 rounded-xl bg-emerald-500 px-3 py-2 text-white hover:bg-emerald-600"
  >
    Nachgefüllt
  </button>
</div>

</>
)}


          </div>
        );
      })
  )}
</div>
</div>
</main>
);
}