/* eslint-disable react-hooks/refs -- these are the hooks themselves, which keep their last value in a ref */
// React for the light pages: Preact, plus the parts of React 19 this site uses that Preact 10 lacks.
import { options, type VNode } from "preact";
import React, {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  type Context,
} from "preact/compat";

// @ts-expect-error -- its types say "export =", its modules have names
export * from "preact/compat";
export default React;

type AnyRef = { current: unknown } | ((value: unknown) => void) | null | undefined;
type Fn = (...args: never[]) => unknown;

// Whether the page's own HTML is being taken over: until it is, a store must read as it did when the HTML was printed.
let adopting = false;
const printing = typeof window === "undefined";
export function whileAdopting(run: () => void): void {
  adopting = true;
  try {
    run();
  } finally {
    adopting = false;
  }
}

// React 19 hands a function component its ref as a prop, and focuses an autoFocus field that appears later.
type Handed = {
  ref?: AnyRef;
  autoFocus?: boolean;
  children?: unknown;
  dangerouslySetInnerHTML?: { __html: string };
};
const focused = new WeakSet<object>();
const before = options.vnode;
options.vnode = (vnode: VNode) => {
  const props = vnode.props as Handed;
  if (typeof vnode.type === "function") {
    if (vnode.ref && !(vnode.type.prototype as { render?: unknown } | undefined)?.render) {
      props.ref = vnode.ref as AnyRef;
      vnode.ref = null as never;
    }
  } else if (vnode.type === "style" && typeof props.children === "string") {
    // Printed as text, a quote in a style would become &quot;, which CSS doesn't read.
    props.dangerouslySetInnerHTML = { __html: props.children };
    delete props.children;
  } else if (props.autoFocus && !printing && !adopting) {
    const given = vnode.ref as AnyRef;
    vnode.ref = ((element: HTMLElement | null) => {
      if (typeof given === "function") given(element);
      else if (given) given.current = element;
      if (!element || focused.has(element)) return;
      focused.add(element);
      element.focus();
    }) as never;
  }
  before?.(vnode);
};

// Effects run in the next task, as React's do. Preact waits for a frame, so a key pressed right after a menu opened
// came before the menu listened for it.
let held: (() => void)[] | null = null;
options.requestAnimationFrame = (run) => void (held ? held.push(run) : setTimeout(run));

// Runs `start` and then the effects and redraws it asks for, so the first picture is already the settled one: signed in
// or out, and the search in the address.
const ROUNDS = 6;
export function settling(start: () => void): void {
  const later = options.debounceRendering;
  held = [];
  options.debounceRendering = (run) => void held!.push(run);
  try {
    start();
    for (let round = 0; round < ROUNDS && held.length; round++) {
      const now = held;
      held = [];
      for (const run of now) run();
    }
  } finally {
    const rest = held;
    held = null;
    options.debounceRendering = later;
    for (const run of rest) setTimeout(run);
  }
}

export function useSyncExternalStore<T>(
  subscribe: (changed: () => void) => () => void,
  read: () => T,
  readPrinted?: () => T,
): T {
  const printedRef = useRef(
    (adopting || printing) && readPrinted ? { value: readPrinted() } : null,
  );
  const value = printedRef.current ? printedRef.current.value : read();
  const [, again] = useReducer((n: number) => n + 1, 0);
  const latestRef = useRef({ value, read });
  useLayoutEffect(() => {
    latestRef.current = { value, read };
    printedRef.current = null;
    if (!Object.is(value, read())) again(0);
  }, [subscribe, value, read]);
  useEffect(() => {
    const check = () => {
      if (!Object.is(latestRef.current.value, latestRef.current.read())) again(0);
    };
    check();
    return subscribe(check);
  }, [subscribe]);
  return value;
}

export function useEffectEvent<F extends Fn>(run: F): F {
  const latestRef = useRef(run);
  useLayoutEffect(() => {
    latestRef.current = run;
  });
  return useCallback(((...args: never[]) => latestRef.current(...args)) as F, []);
}

export const use = <T>(context: Context<T>): T => useContext(context);
export const cache = <F extends Fn>(run: F): F => run;
