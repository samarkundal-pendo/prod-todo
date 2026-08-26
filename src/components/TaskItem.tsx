"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Task } from "@/lib/types";

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (
    id: string,
    updates: Partial<Pick<Task, "title" | "priority">>,
  ) => void;
  draggable?: boolean;
}

export function TaskItem({
  task,
  onToggle,
  onDelete,
  onUpdate,
  draggable = false,
}: TaskItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled: !draggable || isEditing,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  function handleSave() {
    const trimmed = editTitle.trim();
    if (trimmed && trimmed !== task.title) {
      onUpdate(task.id, { title: trimmed });
      window.pendo?.track("task_edited", {
        priority: task.priority,
        title_length_before: task.title.length,
        title_length_after: trimmed.length,
      });
    }
    setIsEditing(false);
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 ${
        task.completed ? "opacity-50" : ""
      } ${isDragging ? "z-50 opacity-70 shadow-lg bg-white dark:bg-zinc-900 rounded-xl" : ""}`}
    >
      {draggable && !task.completed && (
        <button
          {...attributes}
          {...listeners}
          className="mt-1 flex shrink-0 cursor-grab touch-none items-center text-zinc-300 hover:text-zinc-400 active:cursor-grabbing dark:text-zinc-600 dark:hover:text-zinc-500"
          tabIndex={-1}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
            <circle cx="3.5" cy="2" r="1" />
            <circle cx="8.5" cy="2" r="1" />
            <circle cx="3.5" cy="6" r="1" />
            <circle cx="8.5" cy="6" r="1" />
            <circle cx="3.5" cy="10" r="1" />
            <circle cx="8.5" cy="10" r="1" />
          </svg>
        </button>
      )}

      <button
        onClick={() => onToggle(task.id)}
        className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          task.completed
            ? "border-emerald-500 bg-emerald-500 text-white"
            : "border-zinc-300 hover:border-zinc-400 dark:border-zinc-600 dark:hover:border-zinc-500"
        }`}
      >
        {task.completed && (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path
              d="M2 5L4 7L8 3"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>

      {isEditing ? (
        <input
          autoFocus
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          onBlur={handleSave}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSave();
            if (e.key === "Escape") {
              setEditTitle(task.title);
              setIsEditing(false);
            }
          }}
          className="flex-1 bg-transparent text-sm text-zinc-900 outline-none dark:text-zinc-100"
        />
      ) : (
        <span
          onDoubleClick={() => {
            if (!task.completed) {
              setIsEditing(true);
              setEditTitle(task.title);
            }
          }}
          className={`flex-1 text-sm ${
            task.completed
              ? "text-zinc-400 line-through dark:text-zinc-500"
              : "text-zinc-800 dark:text-zinc-200"
          }`}
        >
          {task.title}
        </span>
      )}

      <button
        onClick={() => onDelete(task.id)}
        className="shrink-0 text-zinc-300 opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100 dark:text-zinc-600 dark:hover:text-red-400"
        title="Delete"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path
            d="M4 4L10 10M10 4L4 10"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
}
