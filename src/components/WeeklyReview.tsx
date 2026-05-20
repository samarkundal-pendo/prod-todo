"use client";

import { Task, PRIORITY_LABELS } from "@/lib/types";
import { getWeekDates, getTasksForDate } from "@/lib/storage";

interface WeeklyReviewProps {
  tasks: Task[];
  today: string;
}

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function WeeklyReview({ tasks, today }: WeeklyReviewProps) {
  const weekDates = getWeekDates(today);
  const totalCompleted = weekDates.reduce(
    (sum, date) => sum + getTasksForDate(tasks, date).filter((t) => t.completed).length,
    0
  );
  const totalTasks = weekDates.reduce(
    (sum, date) => sum + getTasksForDate(tasks, date).length,
    0
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <div className="mb-4 flex items-baseline justify-between">
          <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">This Week</h3>
          <p className="text-xs text-zinc-400">
            {totalCompleted}/{totalTasks} completed
          </p>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {weekDates.map((date, i) => {
            const dayTasks = getTasksForDate(tasks, date);
            const done = dayTasks.filter((t) => t.completed).length;
            const total = dayTasks.length;
            const isToday = date === today;
            const ratio = total > 0 ? done / total : 0;

            return (
              <div
                key={date}
                className={`flex flex-col items-center rounded-lg p-2 ${
                  isToday
                    ? "bg-zinc-100 ring-1 ring-zinc-300 dark:bg-zinc-800 dark:ring-zinc-600"
                    : ""
                }`}
              >
                <span className={`text-[10px] font-medium ${isToday ? "text-zinc-900 dark:text-zinc-100" : "text-zinc-400"}`}>
                  {DAY_NAMES[i]}
                </span>
                <div
                  className={`mt-1.5 flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                    total === 0
                      ? "text-zinc-300 dark:text-zinc-600"
                      : ratio === 1
                      ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
                      : ratio > 0
                      ? "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400"
                      : "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                  }`}
                >
                  {total > 0 ? `${done}/${total}` : "-"}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {weekDates
        .filter((date) => {
          const dayTasks = getTasksForDate(tasks, date);
          return dayTasks.some((t) => t.completed);
        })
        .reverse()
        .map((date) => {
          const dayTasks = getTasksForDate(tasks, date);
          const completed = dayTasks.filter((t) => t.completed);
          const dateObj = new Date(date + "T00:00:00");
          const label = dateObj.toLocaleDateString("en-US", {
            weekday: "long",
            month: "short",
            day: "numeric",
          });

          return (
            <div key={date} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
              <div className="mb-2 flex items-baseline justify-between">
                <h4 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {date === today ? "Today" : label}
                </h4>
                <span className="text-xs text-zinc-400">
                  {completed.length} done
                </span>
              </div>
              <div className="space-y-1">
                {completed.map((task) => (
                  <div key={task.id} className="flex items-center gap-2 px-1 py-1">
                    <div className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <svg width="8" height="8" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <span className="text-sm text-zinc-500 line-through dark:text-zinc-400">
                      {task.title}
                    </span>
                    <span className="text-[10px] text-zinc-300 dark:text-zinc-600">
                      {PRIORITY_LABELS[task.priority]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
    </div>
  );
}
