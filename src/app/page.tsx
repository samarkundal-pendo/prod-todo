"use client";

import { useState, useCallback } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useTasks } from "@/lib/useTasks";
import { getToday, getTasksForDate, getUnfinishedPastTasks } from "@/lib/storage";
import { PRIORITY_ORDER, Priority, type Task } from "@/lib/types";
import { QuickAdd } from "@/components/QuickAdd";
import { PriorityLane } from "@/components/PriorityLane";
import { DoneLog } from "@/components/DoneLog";
import { CarryForward } from "@/components/CarryForward";
import { WeeklyReview } from "@/components/WeeklyReview";

type View = "today" | "week";

export default function Home() {
  const { tasks, loaded, addTask, toggleTask, deleteTask, carryForward, dismissTask, updateTask, moveTask } =
    useTasks();
  const [view, setView] = useState<View>("today");
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const today = getToday();
  const todayTasks = getTasksForDate(tasks, today);
  const pastTasks = getUnfinishedPastTasks(tasks, today);

  const activeTodayCount = todayTasks.filter((t) => !t.completed).length;
  const doneTodayCount = todayTasks.filter((t) => t.completed).length;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const task = tasks.find((t) => t.id === event.active.id);
      if (task) setActiveTask(task);
    },
    [tasks]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveTask(null);
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const draggedTaskId = active.id as string;
      const draggedTask = tasks.find((t) => t.id === draggedTaskId);
      if (!draggedTask) return;

      const overId = over.id as string;
      const isPriorityLane = PRIORITY_ORDER.includes(overId as Priority);

      if (isPriorityLane) {
        const targetPriority = overId as Priority;
        const laneTasks = todayTasks
          .filter((t) => t.priority === targetPriority && !t.completed)
          .sort((a, b) => a.sortOrder - b.sortOrder);
        if (draggedTask.priority !== targetPriority && typeof pendo !== "undefined") {
          pendo.track("task_priority_changed", {
            taskId: draggedTaskId,
            title: draggedTask.title,
            previousPriority: draggedTask.priority,
            newPriority: targetPriority,
            newIndex: laneTasks.length,
            date: draggedTask.date,
          });
        } else if (draggedTask.priority === targetPriority && typeof pendo !== "undefined") {
          const oldIndex = laneTasks.findIndex((t) => t.id === draggedTaskId);
          const newIndex = laneTasks.length - 1;
          if (oldIndex !== newIndex) {
            pendo.track("task_reordered", {
              taskId: draggedTaskId,
              title: draggedTask.title,
              priority: targetPriority,
              oldIndex,
              newIndex,
              date: draggedTask.date,
            });
          }
        }
        moveTask(draggedTaskId, targetPriority, laneTasks.length);
      } else {
        const overTask = tasks.find((t) => t.id === overId);
        if (!overTask) return;
        const targetPriority = overTask.priority;
        const laneTasks = todayTasks
          .filter((t) => t.priority === targetPriority && !t.completed && t.id !== draggedTaskId)
          .sort((a, b) => a.sortOrder - b.sortOrder);
        const overIndex = laneTasks.findIndex((t) => t.id === overId);
        if (draggedTask.priority !== targetPriority && typeof pendo !== "undefined") {
          pendo.track("task_priority_changed", {
            taskId: draggedTaskId,
            title: draggedTask.title,
            previousPriority: draggedTask.priority,
            newPriority: targetPriority,
            newIndex: overIndex >= 0 ? overIndex : laneTasks.length,
            date: draggedTask.date,
          });
        } else if (draggedTask.priority === targetPriority && typeof pendo !== "undefined") {
          const fullLaneTasks = todayTasks
            .filter((t) => t.priority === targetPriority && !t.completed)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          const oldIndex = fullLaneTasks.findIndex((t) => t.id === draggedTaskId);
          const newIndex = overIndex >= 0 ? overIndex : laneTasks.length;
          if (oldIndex !== newIndex) {
            pendo.track("task_reordered", {
              taskId: draggedTaskId,
              title: draggedTask.title,
              priority: targetPriority,
              oldIndex,
              newIndex,
              date: draggedTask.date,
            });
          }
        }
        moveTask(draggedTaskId, targetPriority, overIndex >= 0 ? overIndex : laneTasks.length);
      }
    },
    [tasks, todayTasks, moveTask]
  );

  if (!loaded) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-600" />
      </div>
    );
  }

  const dateObj = new Date(today + "T00:00:00");
  const formattedDate = dateObj.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-zinc-100 bg-white/80 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {formattedDate}
            </h1>
          </div>
          <nav className="flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800">
            <button
              onClick={() => setView("today")}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                view === "today"
                  ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300"
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setView("week")}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                view === "week"
                  ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300"
              }`}
            >
              Week
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        {view === "today" ? (
          <div className="space-y-4">
            <CarryForward
              tasks={pastTasks}
              onCarryForward={carryForward}
              onDismiss={dismissTask}
              onDismissAll={() => {
                if (typeof pendo !== "undefined") {
                  pendo.track("tasks_bulk_dismissed", {
                    taskCount: pastTasks.length,
                    taskIds: pastTasks.map((t) => t.id).join(","),
                    taskPriorities: pastTasks.map((t) => t.priority).join(","),
                  });
                }
                pastTasks.forEach((t) => dismissTask(t.id));
              }}
            />

            <QuickAdd onAdd={addTask} />

            {activeTodayCount === 0 && doneTodayCount === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-3 text-3xl">
                  <span className="grayscale">&#9744;</span>
                </div>
                <p className="text-sm font-medium text-zinc-400 dark:text-zinc-500">
                  No tasks for today
                </p>
                <p className="mt-1 text-xs text-zinc-300 dark:text-zinc-600">
                  Press <kbd className="rounded border border-zinc-200 bg-zinc-50 px-1 py-0.5 font-mono text-[10px] dark:border-zinc-700 dark:bg-zinc-800">N</kbd> to add one
                </p>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              >
                {PRIORITY_ORDER.map((priority) => (
                  <PriorityLane
                    key={priority}
                    priority={priority}
                    tasks={todayTasks}
                    onToggle={toggleTask}
                    onDelete={deleteTask}
                    onUpdate={updateTask}
                  />
                ))}

                <DragOverlay>
                  {activeTask ? (
                    <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-800 shadow-xl dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                      {activeTask.title}
                    </div>
                  ) : null}
                </DragOverlay>

                <DoneLog
                  tasks={todayTasks}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                  onUpdate={updateTask}
                />
              </DndContext>
            )}

            {activeTodayCount > 0 && (
              <div className="pt-2 text-center text-xs text-zinc-300 dark:text-zinc-600">
                {activeTodayCount} remaining · {doneTodayCount} done
              </div>
            )}
          </div>
        ) : (
          <WeeklyReview tasks={tasks} today={today} />
        )}
      </main>
    </div>
  );
}
