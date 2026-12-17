"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Droplets,
  FlaskConical,
  ClipboardList,
  Package,
} from "lucide-react";

interface QuickAction {
  label: string;
  href: string;
  icon: React.ElementType;
  color: string;
}

const actions: QuickAction[] = [
  {
    label: "Wasserwechsel",
    href: "/water-change",
    icon: Droplets,
    color: "bg-blue-500",
  },
  {
    label: "Wasserwerte",
    href: "/water-values",
    icon: FlaskConical,
    color: "bg-emerald-500",
  },
  {
    label: "Aufgaben",
    href: "/tasks",
    icon: ClipboardList,
    color: "bg-amber-500",
  },
  {
    label: "Inventar",
    href: "/inventory?filter=critical",
    icon: Package,
    color: "bg-violet-500",
  },
];

export default function QuickActions() {
  const [inventoryAlarm, setInventoryAlarm] =
    useState(false);

    useEffect(() => {
      const checkInventoryAlarm = () => {
        const storedInventory =
          localStorage.getItem("thaloro_inventory");
    
        if (!storedInventory) {
          setInventoryAlarm(false);
          return;
        }
    
        try {
          const inventory =
            JSON.parse(storedInventory);
    
          const hasCriticalItem =
            inventory.some((item: any) => {
              const percentage =
                item.maxAmount > 0
                  ? (item.amount /
                      item.maxAmount) *
                    100
                  : 0;
    
              return percentage <= 20;
            });
    
          setInventoryAlarm(hasCriticalItem);
        } catch {
          setInventoryAlarm(false);
        }
      };
    
      checkInventoryAlarm();
    
      const interval = setInterval(
        checkInventoryAlarm,
        2000
      );
    
      return () => clearInterval(interval);
    }, []);

  return (
    <div className="rounded-3xl bg-slate-950 p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold text-white">
        Schnellaktionen
      </h2>

      <div className="grid grid-cols-2 gap-3">
        {actions.map((action) => {
          const Icon = action.icon;

          const showInventoryAlert =
  action.label === "Inventar" &&
  inventoryAlarm;

          return (
            <Link
              key={action.label}
              href={action.href}
              className="
                flex
                flex-col
                items-center
                justify-center
                gap-3
                rounded-2xl
                border
                border-slate-700
                p-5
                transition-all
                hover:border-slate-500
              "
            >
              <div className="relative">
  <div
    className={`
      flex
      h-12
      w-12
      items-center
      justify-center
      rounded-full
      ${action.color}
      ${
        showInventoryAlert
          ? "inventory-alert"
          : ""
      }
    `}
  >
    <Icon
      size={24}
      className="text-white"
    />
  </div>

  {showInventoryAlert && (
    <span
      className="
        absolute
        right-0
        top-0
        h-3
        w-3
        rounded-full
        bg-red-500
        ring-2
        ring-slate-950
      "
    />
  )}
</div>

              <span className="text-sm font-medium text-white">
                {action.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}