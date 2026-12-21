// Which listed job the map points at: the row under the pointer, else the one last picked.
// Each pick counts a turn, so picking the same row again still brings the map back to it.
export type JobFocusState = { hover: string | null; picked: string | null; turn: number };

export type JobFocus = {
  get: () => JobFocusState;
  subscribe: (listener: () => void) => () => void;
  set: (next: Partial<Omit<JobFocusState, "turn">>) => void;
};

const NONE: JobFocusState = { hover: null, picked: null, turn: 0 };

// A small store outside React, so hovering a row redraws the map's tip, not the whole list.
export function createJobFocus(): JobFocus {
  let state = NONE;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set(next) {
      const merged = { ...state, ...next };
      const picking = typeof next.picked === "string";
      if (!picking && merged.hover === state.hover && merged.picked === state.picked) return;
      state = picking ? { ...merged, turn: state.turn + 1 } : merged;
      for (const listener of listeners) listener();
    },
  };
}

export function serverFocus(): JobFocusState {
  return NONE;
}
