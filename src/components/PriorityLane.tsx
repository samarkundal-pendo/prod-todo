"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Task, Priority, PRIORITY_LABELS } from "@/lib/types";
import { TaskItem } from "./TaskItem";

interface PriorityLaneProps {
  priority: Priority;
  tasks: Task[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Pick<Task, "title" | "priority">>) => void;
}

const PRIORITY_STYLES: Record<Priority, { dot: string; badge: string; dropzone: string }> = {
  must: {
    dot: "bg-red-500",
    badge: "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400",
    dropzone: "ring-red-200 bg-red-50/50 dark:ring-red-800/50 dark:bg-red-900/10",
  },
  should: {
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400",
    dropzone: "ring-amber-200 bg-amber-50/50 dark:ring-amber-800/50 dark:bg-amber-900/10",
  },
  could: {
    dot: "bg-blue-500",
    badge: "bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400",
    dropzone: "ring-blue-200 bg-blue-50/50 dark:ring-blue-800/50 dark:bg-blue-900/10",
  },
};

export function PriorityLane({ priority, tasks, onToggle, onDelete, onUpdate }: PriorityLaneProps) {
  const activeTasks = tasks
    .filter((t) => !t.completed && t.priority === priority)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const styles = PRIORITY_STYLES[priority];

  const { setNodeRef, isOver } = useDroppable({ id: priority });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-xl transition-all ${
        isOver ? `ring-2 ${styles.dropzone}` : ""
      } ${activeTasks.length === 0 && !isOver ? "py-1" : ""}`}
    >
      <div className="flex items-center gap-2 px-3 py-2">
        <div className={`h-2 w-2 rounded-full ${styles.dot}`} />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
          {PRIORITY_LABELS[priority]}
        </h3>
        {activeTasks.length > 0 && (
          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${styles.badge}`}>
            {activeTasks.length}
          </span>
        )}
      </div>
      <SortableContext items={activeTasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className={`min-h-[8px] ${activeTasks.length === 0 && isOver ? "min-h-[40px]" : ""}`}>
          {activeTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={onToggle}
              onDelete={onDelete}
              onUpdate={onUpdate}
              draggable
            />
          ))}
        </div>
      </SortableContext>
    </div>
  );
}
