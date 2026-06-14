import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface LastVisited {
  questionId: string;
  topicId: string;
  title: string;
}

interface ProgressState {
  done: Record<string, true>;
  bookmarked: Record<string, true>;
  lastVisited: LastVisited | null;
  toggleDone: (id: string) => void;
  toggleBookmark: (id: string) => void;
  setLastVisited: (visit: LastVisited) => void;
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      done: {},
      bookmarked: {},
      lastVisited: null,
      toggleDone: (id) =>
        set((s) => {
          const done = { ...s.done };
          if (done[id]) delete done[id];
          else done[id] = true;
          return { done };
        }),
      toggleBookmark: (id) =>
        set((s) => {
          const bookmarked = { ...s.bookmarked };
          if (bookmarked[id]) delete bookmarked[id];
          else bookmarked[id] = true;
          return { bookmarked };
        }),
      setLastVisited: (lastVisited) => set({ lastVisited }),
    }),
    { name: 'prephub-progress' },
  ),
);

/** Count how many of the given question ids are marked done. */
export function countDone(done: Record<string, true>, ids: string[]): number {
  let n = 0;
  for (const id of ids) if (done[id]) n++;
  return n;
}
