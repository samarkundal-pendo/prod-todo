"use client";

import { useState, useEffect, useCallback } from "react";
import { Task, Priority } from "./types";
import { loadTasks, saveTasks, generateId, getToday } from "./storage";

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const loaded = loadTasks().map((t) => ({
      ...t,
      sortOrder: t.sortOrder ?? 0,
    }));
    setTasks(loaded);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      saveTasks(tasks);
    }
  }, [tasks, loaded]);

  const addTask = useCallback(
    (title: string, priority: Priority, date?: string) => {
      const task: Task = {
        id: generateId(),
        title,
        priority,
        completed: false,
        date: date || getToday(),
        createdAt: new Date().toISOString(),
        sortOrder: Date.now(),
      };
      setTasks((prev) => [...prev, task]);
    },
    [],
  );

  const toggleTask = useCallback((id: string) => {
    let trackedTask: Task | undefined;
    setTasks((prev) => {
      trackedTask = prev.find((t) => t.id === id);
      return prev.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : undefined,
            }
          : t,
      );
    });
    if (trackedTask && !trackedTask.completed) {
      const taskAgeDays = Math.floor(
        (Date.now() - new Date(trackedTask.createdAt).getTime()) /
          (1000 * 60 * 60 * 24),
      );
      window.pendo?.track("task_completed", {
        priority: trackedTask.priority,
        task_age_days: taskAgeDays,
        date: trackedTask.date,
      });
    } else if (trackedTask?.completed) {
      window.pendo?.track("task_uncompleted", {
        priority: trackedTask.priority,
        date: trackedTask.date,
      });
    }
  }, []);

  const deleteTask = useCallback((id: string) => {
    let trackedTask: Task | undefined;
    setTasks((prev) => {
      trackedTask = prev.find((t) => t.id === id);
      return prev.filter((t) => t.id !== id);
    });
    if (trackedTask) {
      const taskAgeDays = Math.floor(
        (Date.now() - new Date(trackedTask.createdAt).getTime()) /
          (1000 * 60 * 60 * 24),
      );
      window.pendo?.track("task_deleted", {
        priority: trackedTask.priority,
        was_completed: trackedTask.completed,
        task_age_days: taskAgeDays,
        date: trackedTask.date,
      });
    }
  }, []);

  const carryForward = useCallback((taskIds: string[]) => {
    const today = getToday();
    let carriedTasks: Task[] = [];
    setTasks((prev) => {
      carriedTasks = prev.filter((t) => taskIds.includes(t.id));
      return prev.map((t) =>
        taskIds.includes(t.id) ? { ...t, date: today } : t,
      );
    });
    if (carriedTasks.length > 0) {
      window.pendo?.track("tasks_carried_forward", {
        task_count: carriedTasks.length,
        is_bulk: carriedTasks.length > 1,
        task_priorities: carriedTasks.map((t) => t.priority).join(","),
        original_dates: [...new Set(carriedTasks.map((t) => t.date))].join(","),
      });
    }
  }, []);

  const dismissTask = useCallback((id: string) => {
    let trackedTask: Task | undefined;
    setTasks((prev) => {
      trackedTask = prev.find((t) => t.id === id);
      return prev.map((t) =>
        t.id === id
          ? { ...t, completed: true, completedAt: new Date().toISOString() }
          : t,
      );
    });
    if (trackedTask) {
      const daysOverdue = Math.floor(
        (new Date(getToday()).getTime() -
          new Date(trackedTask.date).getTime()) /
          (1000 * 60 * 60 * 24),
      );
      window.pendo?.track("task_dismissed", {
        priority: trackedTask.priority,
        original_date: trackedTask.date,
        days_overdue: daysOverdue,
      });
    }
  }, []);

  const updateTask = useCallback(
    (id: string, updates: Partial<Pick<Task, "title" | "priority">>) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...updates } : t)),
      );
    },
    [],
  );

  const moveTask = useCallback(
    (taskId: string, newPriority: Priority, newIndex: number) => {
      setTasks((prev) => {
        const laneTasks = prev
          .filter(
            (t) =>
              t.priority === newPriority &&
              !t.completed &&
              t.date === getToday(),
          )
          .sort((a, b) => a.sortOrder - b.sortOrder);

        let newSortOrder: number;
        const movingTask = prev.find((t) => t.id === taskId);
        const isAlreadyInLane = movingTask?.priority === newPriority;
        const filteredLane = isAlreadyInLane
          ? laneTasks.filter((t) => t.id !== taskId)
          : laneTasks;

        if (filteredLane.length === 0) {
          newSortOrder = Date.now();
        } else if (newIndex === 0) {
          newSortOrder = filteredLane[0].sortOrder - 1;
        } else if (newIndex >= filteredLane.length) {
          newSortOrder = filteredLane[filteredLane.length - 1].sortOrder + 1;
        } else {
          newSortOrder =
            (filteredLane[newIndex - 1].sortOrder +
              filteredLane[newIndex].sortOrder) /
            2;
        }

        return prev.map((t) =>
          t.id === taskId
            ? { ...t, priority: newPriority, sortOrder: newSortOrder }
            : t,
        );
      });
    },
    [],
  );

  const reorderTasks = useCallback((orderedIds: string[]) => {
    setTasks((prev) => {
      const updated = [...prev];
      orderedIds.forEach((id, index) => {
        const task = updated.find((t) => t.id === id);
        if (task) task.sortOrder = index;
      });
      return updated;
    });
  }, []);

  return {
    tasks,
    loaded,
    addTask,
    toggleTask,
    deleteTask,
    carryForward,
    dismissTask,
    updateTask,
    moveTask,
    reorderTasks,
  };
}
