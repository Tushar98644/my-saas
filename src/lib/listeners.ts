export function createListeners({ storage = false } = {}) {
  const listeners = new Set<() => void>();
  return {
    notify(): void {
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      if (storage) window.addEventListener("storage", listener);
      return () => {
        listeners.delete(listener);
        if (storage) window.removeEventListener("storage", listener);
      };
    },
  };
}
