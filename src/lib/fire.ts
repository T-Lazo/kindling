/** Lets any screen feed the campfire without knowing where it is drawn. */
type Listener = (amount: number) => void;

const listeners = new Set<Listener>();

export function stoke(amount = 1) {
  for (const listener of listeners) listener(amount);
}

export function onStoke(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
