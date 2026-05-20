export type Priority = "must" | "should" | "could";

export interface Task {
  id: string;
  title: string;
  priority: Priority;
  completed: boolean;
  date: string; // YYYY-MM-DD
  createdAt: string;
  completedAt?: string;
  sortOrder: number;
}

export interface DayData {
  date: string;
  tasks: Task[];
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  must: "Must Do",
  should: "Should Do",
  could: "Could Do",
};

export const PRIORITY_ORDER: Priority[] = ["must", "should", "could"];
