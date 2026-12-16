import { StatusCard } from "../components/dashboard/status-card";
import { AquariumSwitcher } from "../components/dashboard/aquarium-switcher";
import { MetricCard } from "../components/dashboard/metric-card";
import QuickActions from "../components/dashboard/quick-actions";
import { TasksList } from "../components/dashboard/tasks-list";
import { aquarium } from "../lib/data/aquarium";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#F4F7F6] p-4">
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-3xl font-semibold text-[#1C2B2A]">
            Heute
          </h1>
        </div>

        <p className="mb-4 text-sm text-[#5E706E]">
          14. Dez.
        </p>

        <AquariumSwitcher />

        <StatusCard
          title="Handeln"
          message="Nitrat liegt außerhalb des üblichen Bereichs."
          details="Dazu 1 überfällige Aufgabe."
        />

        <div className="mt-4 grid grid-cols-2 gap-2">
          <MetricCard
            label="Temperatur"
            value={`${aquarium.temperature} °C`}
          />

          <MetricCard
            label="Nitrat"
            value={`${aquarium.nitrate} mg/l`}
          />

          <MetricCard
            label="pH"
            value={`${aquarium.ph}`}
          />

          <MetricCard
            label="KH"
            value={`${aquarium.kh}`}
          />
        </div>

        <div className="mt-4">
          <QuickActions />
        </div>

        <div className="mt-4">
          <TasksList />
        </div>
      </div>
    </main>
  );
}