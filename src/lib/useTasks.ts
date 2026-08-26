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

  const toggleTask = useCallback(
    (id: string) => {
      const task = tasks.find((t) => t.id === id);
      if (task && !task.completed) {
        const taskAgeSeconds = Math.floor(
          (Date.now() - new Date(task.createdAt).getTime()) / 1000,
        );
        window.pendo?.track("task_completed", {
          priority: task.priority,
          date: task.date,
          task_age_seconds: taskAgeSeconds,
        });
      }
      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                completed: !t.completed,
                completedAt: !t.completed
                  ? new Date().toISOString()
                  : undefined,
              }
            : t,
        ),
      );
    },
    [tasks],
  );

  const deleteTask = useCallback(
    (id: string) => {
      const task = tasks.find((t) => t.id === id);
      if (task) {
        window.pendo?.track("task_deleted", {
          priority: task.priority,
          was_completed: task.completed,
          date: task.date,
        });
      }
      setTasks((prev) => prev.filter((t) => t.id !== id));
    },
    [tasks],
  );

  const carryForward = useCallback((taskIds: string[]) => {
    const today = getToday();
    setTasks((prev) =>
      prev.map((t) => (taskIds.includes(t.id) ? { ...t, date: today } : t)),
    );
  }, []);

  const dismissTask = useCallback(
    (id: string) => {
      const task = tasks.find((t) => t.id === id);
      if (task) {
        const taskDate = new Date(task.date + "T00:00:00");
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const daysOverdue = Math.floor(
          (now.getTime() - taskDate.getTime()) / (1000 * 60 * 60 * 24),
        );
        window.pendo?.track("task_dismissed", {
          priority: task.priority,
          original_date: task.date,
          days_overdue: daysOverdue,
        });
      }
      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, completed: true, completedAt: new Date().toISOString() }
            : t,
        ),
      );
    },
    [tasks],
  );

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
