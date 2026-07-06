import type { Filter, Task } from "./types";

type Listener = () => void;

interface State {
  tasks: Task[];
  filter: Filter;
}

const state: State = {
  tasks: [],
  filter: "all",
};

const listeners = new Set<Listener>();

function notify(): void {
  for (const listener of listeners) listener();
}

export const store = {
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  getTasks(): Task[] {
    return state.tasks;
  },

  getFilteredTasks(): Task[] {
    switch (state.filter) {
      case "active":
        return state.tasks.filter((t) => !t.completed);
      case "completed":
        return state.tasks.filter((t) => t.completed);
      default:
        return state.tasks;
    }
  },

  getFilter(): Filter {
    return state.filter;
  },

  setFilter(filter: Filter): void {
    state.filter = filter;
    notify();
  },

  setTasks(tasks: Task[]): void {
    state.tasks = tasks;
    notify();
  },

  upsertTask(task: Task): void {
    const index = state.tasks.findIndex((t) => t.id === task.id);
    if (index === -1) {
      state.tasks = [...state.tasks, task];
    } else {
      state.tasks = state.tasks.map((t) => (t.id === task.id ? task : t));
    }
    notify();
  },

  removeTask(id: number): void {
    state.tasks = state.tasks.filter((t) => t.id !== id);
    notify();
  },
};
