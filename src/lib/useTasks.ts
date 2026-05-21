"use client";

import { useState, useEffect, useCallback } from "react";
import { Task, Priority } from "./types";
import { loadTasks, saveTasks, generateId, getToday, getTasksForDate } from "./storage";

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
    []
  );

  const toggleTask = useCallback((id: string) => {
    setTasks((prev) => {
      const task = prev.find((t) => t.id === id);
      if (task && typeof pendo !== "undefined") {
        if (!task.completed) {
          const completedAt = new Date().toISOString();
          const createdTime = new Date(task.createdAt).getTime();
          const timeToComplete = Date.now() - createdTime;
          pendo.track("task_completed", {
            taskId: task.id,
            title: task.title,
            priority: task.priority,
            date: task.date,
            completedAt,
            timeToComplete,
          });
        } else {
          pendo.track("task_uncompleted", {
            taskId: task.id,
            title: task.title,
            priority: task.priority,
            date: task.date,
          });
        }
      }
      const updated = prev.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : undefined,
            }
          : t
      );

      if (task && !task.completed && typeof pendo !== "undefined") {
        const today = getToday();
        const todayTasks = getTasksForDate(updated, today);
        const allCompleted = todayTasks.length > 0 && todayTasks.every((t) => t.completed);
        if (allCompleted) {
          const completedTasks = todayTasks.filter((t) => t.completed);
          const mustCount = completedTasks.filter((t) => t.priority === "must").length;
          const shouldCount = completedTasks.filter((t) => t.priority === "should").length;
          const couldCount = completedTasks.filter((t) => t.priority === "could").length;
          const createdTimes = completedTasks.map((t) => new Date(t.createdAt).getTime());
          const completedTimes = completedTasks
            .map((t) => (t.completedAt ? new Date(t.completedAt).getTime() : 0))
            .filter((t) => t > 0);
          const firstTaskCreatedAt = new Date(Math.min(...createdTimes)).toISOString();
          const lastCompletedAt = new Date(Math.max(...completedTimes)).toISOString();
          const totalDurationMs = Math.max(...completedTimes) - Math.min(...createdTimes);

          pendo.track("daily_tasks_all_completed", {
            totalCompleted: completedTasks.length,
            mustCount,
            shouldCount,
            couldCount,
            date: today,
            firstTaskCreatedAt,
            lastCompletedAt,
            totalDurationMs,
          });
        }
      }

      return updated;
    });
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => {
      const task = prev.find((t) => t.id === id);
      if (task && typeof pendo !== "undefined") {
        pendo.track("task_deleted", {
          taskId: task.id,
          title: task.title,
          priority: task.priority,
          completed: task.completed,
          date: task.date,
        });
      }
      return prev.filter((t) => t.id !== id);
    });
  }, []);

  const carryForward = useCallback(
    (taskIds: string[]) => {
      const today = getToday();
      setTasks((prev) => {
        if (typeof pendo !== "undefined") {
          const carried = prev.filter((t) => taskIds.includes(t.id));
          pendo.track("tasks_carried_forward", {
            taskIds: taskIds.join(","),
            taskCount: taskIds.length,
            isAll: false,
            taskPriorities: carried.map((t) => t.priority).join(","),
          });
        }
        return prev.map((t) =>
          taskIds.includes(t.id) ? { ...t, date: today } : t
        );
      });
    },
    []
  );

  const dismissTask = useCallback((id: string) => {
    setTasks((prev) => {
      const task = prev.find((t) => t.id === id);
      if (task && typeof pendo !== "undefined") {
        pendo.track("task_dismissed", {
          taskId: task.id,
          title: task.title,
          priority: task.priority,
          originalDate: task.date,
          dismissedAt: new Date().toISOString(),
        });
      }
      return prev.map((t) =>
        t.id === id ? { ...t, completed: true, completedAt: new Date().toISOString() } : t
      );
    });
  }, []);

  const updateTask = useCallback((id: string, updates: Partial<Pick<Task, "title" | "priority">>) => {
    setTasks((prev) => {
      const task = prev.find((t) => t.id === id);
      if (task && typeof pendo !== "undefined") {
        pendo.track("task_edited", {
          taskId: task.id,
          updatedFields: Object.keys(updates).join(","),
          newTitle: updates.title ?? task.title,
          newPriority: updates.priority ?? task.priority,
          previousPriority: task.priority,
        });
      }
      return prev.map((t) => (t.id === id ? { ...t, ...updates } : t));
    });
  }, []);

  const moveTask = useCallback(
    (taskId: string, newPriority: Priority, newIndex: number) => {
      setTasks((prev) => {
        const laneTasks = prev
          .filter((t) => t.priority === newPriority && !t.completed && t.date === getToday())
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
            (filteredLane[newIndex - 1].sortOrder + filteredLane[newIndex].sortOrder) / 2;
        }

        return prev.map((t) =>
          t.id === taskId
            ? { ...t, priority: newPriority, sortOrder: newSortOrder }
            : t
        );
      });
    },
    []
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
