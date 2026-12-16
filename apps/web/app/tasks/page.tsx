import { tasks } from "../../lib/data/tasks";

export default function TasksPage() {
  return (
    <main className="min-h-screen bg-[#F4F7F6] p-4">
      <div className="mx-auto max-w-md">
        <h1 className="mb-6 text-3xl font-semibold text-[#1C2B2A]">
          Aufgaben
        </h1>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-[#1C2B2A]">
            Heute
          </h2>

          <div className="space-y-3">
            {tasks.map((task) => (
              <label
                key={task.id}
                className="flex items-center gap-3 text-[#1C2B2A]"
              >
                <input
                  type="checkbox"
                  checked={task.completed}
                  readOnly
                  className="h-4 w-4"
                />
                <span>{task.title}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
