import { StatusCard } from "../components/dashboard/status-card";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#F4F7F6] p-4">
      <div className="mx-auto max-w-md">
        <h1 className="text-3xl font-semibold text-[#1C2B2A]">
          Thaloro
        </h1>

        <p className="mt-2 text-[#5E706E]">
          Der digitale Aquarienmeister
        </p>
        <StatusCard
          title="Handeln"
          message="Nitrat liegt außerhalb des üblichen Bereichs."
          details="Dazu 1 überfällige Aufgabe."
        />
        
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-[#E2E8E6] bg-white p-3">
            <p className="text-sm text-[#5E706E]">Temperatur</p>
            <p className="text-xl font-semibold">24,5 °C</p>
          </div>

          <div className="rounded-xl border border-[#E2E8E6] bg-white p-3">
            <p className="text-sm text-[#5E706E]">pH</p>
            <p className="text-xl font-semibold">6,6</p>
          </div>

          <div className="rounded-xl border border-[#E2E8E6] bg-white p-3">
            <p className="text-sm text-[#5E706E]">NO3</p>
            <p className="text-xl font-semibold text-[#9B3A3A]">80</p>
          </div>

          <div className="rounded-xl border border-[#E2E8E6] bg-white p-3">
            <p className="text-sm text-[#5E706E]">PO4</p>
            <p className="text-xl font-semibold text-[#8A5A00]">1,2</p>
          </div>
        </div>
      </div>
    </main>
  );
}