"use client";

import { Task, PRIORITY_LABELS } from "@/lib/types";

interface CarryForwardProps {
  tasks: Task[];
  onCarryForward: (taskIds: string[]) => void;
  onDismiss: (id: string) => void;
  onDismissAll: () => void;
}

export function CarryForward({
  tasks,
  onCarryForward,
  onDismiss,
  onDismissAll,
}: CarryForwardProps) {
  if (tasks.length === 0) return null;

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800/50 dark:bg-amber-900/10">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-300">
            Unfinished from previous days
          </h3>
          <p className="mt-0.5 text-xs text-amber-600 dark:text-amber-400">
            {tasks.length} task{tasks.length > 1 ? "s" : ""} carried over
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onDismissAll}
            className="rounded-lg px-2.5 py-1 text-xs font-medium text-amber-600 transition-colors hover:bg-amber-100 dark:text-amber-400 dark:hover:bg-amber-900/30"
          >
            Dismiss all
          </button>
          <button
            onClick={() => {
              window.pendo?.track("tasks_carried_forward", {
                task_count: tasks.length,
                priorities: [...new Set(tasks.map((t) => t.priority))]
                  .sort()
                  .join(","),
              });
              onCarryForward(tasks.map((t) => t.id));
            }}
            className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-amber-700 dark:bg-amber-600 dark:hover:bg-amber-500"
          >
            Move all to today
          </button>
        </div>
      </div>
      <div className="space-y-1.5">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex items-center justify-between rounded-lg bg-white/60 px-3 py-2 dark:bg-zinc-800/50"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm text-zinc-700 dark:text-zinc-300">
                {task.title}
              </span>
              <span className="text-[10px] text-zinc-400">
                {PRIORITY_LABELS[task.priority]} · {task.date}
              </span>
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => onDismiss(task.id)}
                className="rounded px-2 py-0.5 text-xs text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-700"
              >
                Dismiss
              </button>
              <button
                onClick={() => {
                  window.pendo?.track("tasks_carried_forward", {
                    task_count: 1,
                    priorities: task.priority,
                  });
                  onCarryForward([task.id]);
                }}
                className="rounded px-2 py-0.5 text-xs text-amber-600 transition-colors hover:bg-amber-100 dark:text-amber-400 dark:hover:bg-amber-900/30"
              >
                Move to today
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
