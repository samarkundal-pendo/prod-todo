"use client";

import { Task } from "@/lib/types";
import { TaskItem } from "./TaskItem";

interface DoneLogProps {
  tasks: Task[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Pick<Task, "title" | "priority">>) => void;
}

export function DoneLog({ tasks, onToggle, onDelete, onUpdate }: DoneLogProps) {
  const completedTasks = tasks.filter((t) => t.completed);

  if (completedTasks.length === 0) return null;

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 px-3 py-2">
        <div className="h-2 w-2 rounded-full bg-emerald-500" />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
          Done
        </h3>
        <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400">
          {completedTasks.length}
        </span>
      </div>
      <div>
        {completedTasks.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            onToggle={onToggle}
            onDelete={onDelete}
            onUpdate={onUpdate}
          />
        ))}
      </div>
    </div>
  );
}
