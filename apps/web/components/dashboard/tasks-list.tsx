interface Task {
    id: number;
    title: string;
    priority: "high" | "medium" | "low";
  }
  
  const todayTasks: Task[] = [
    {
      id: 1,
      title: "10 L Wasserwechsel",
      priority: "high",
    },
    {
      id: 2,
      title: "ProFito dosieren",
      priority: "medium",
    },
  ];
  
  const upcomingTasks: Task[] = [
    {
      id: 3,
      title: "Ferro nachfüllen",
      priority: "low",
    },
    {
      id: 4,
      title: "Pflanzenrückschnitt",
      priority: "low",
    },
  ];
  
  const priorityColors = {
    high: "bg-red-500",
    medium: "bg-amber-500",
    low: "bg-slate-400",
  };
  
  export function TasksList() {
    return (
      <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-xl font-semibold text-[#1C2B2A]">
          Aufgaben
        </h2>
  
        <div className="mb-5">
          <h3 className="mb-3 text-sm font-medium uppercase tracking-wide text-[#5E706E]">
            Heute fällig
          </h3>
  
          <div className="space-y-2">
            {todayTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
              >
                <div
                  className={`h-3 w-3 rounded-full ${
                    priorityColors[task.priority]
                  }`}
                />
  
                <span className="flex-1 text-[#1C2B2A]">
                  {task.title}
                </span>
              </div>
            ))}
          </div>
        </div>
  
        <div>
          <h3 className="mb-3 text-sm font-medium uppercase tracking-wide text-[#5E706E]">
            Demnächst
          </h3>
  
          <div className="space-y-2">
            {upcomingTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
              >
                <div
                  className={`h-3 w-3 rounded-full ${
                    priorityColors[task.priority]
                  }`}
                />
  
                <span className="flex-1 text-[#1C2B2A]">
                  {task.title}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }