// A page's tree, printed and then taken over in the browser: server components are run away, and what is left (plain
// elements, and the "use client" components with their props) is both the HTML and the JSON the browser starts from.
import { Fragment, h, isValidElement, type ComponentType, type VNode } from "preact";

type Props = Record<string, unknown> & { children?: unknown };
type Element = VNode<Props>;

const TAG = "$";

// Names a "use client" component as the browser's table does (src/file#Export); null for any other.
export type NameOf = (type: unknown) => string | null;

const isObject = (value: unknown): value is Props =>
  typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;

const again = (vnode: Element, props: Props) => {
  const copy = h(vnode.type as string, props as never) as unknown as Element;
  copy.key = vnode.key;
  return copy;
};

// Runs every server component in a value, however deep.
export async function run(value: unknown, nameOf: NameOf): Promise<unknown> {
  if (value instanceof Promise) return run(await value, nameOf);
  if (Array.isArray(value)) return Promise.all(value.map((item) => run(item, nameOf)));
  if (isValidElement(value)) {
    const vnode = value as unknown as Element;
    const { type } = vnode;
    if (typeof type === "function" && type !== (Fragment as unknown) && !nameOf(type)) {
      // A Suspense around browser parts: they print as they stand, so there is nothing to wait for.
      if ((type.prototype as { render?: unknown } | undefined)?.render)
        return run(h(Fragment, null, vnode.props.children as never), nameOf);
      const made = await (type as (props: Props) => unknown)(vnode.props);
      return run(made, nameOf);
    }
    return again(vnode, (await runAll(vnode.props, nameOf)) as Props);
  }
  return isObject(value) ? runAll(value, nameOf) : value;
}

async function runAll(props: Props, nameOf: NameOf): Promise<Props> {
  const entries = Object.entries(props).map(
    async ([name, value]) => [name, await run(value, nameOf)] as const,
  );
  return Object.fromEntries(await Promise.all(entries));
}

// Every element of a run tree that `test` picks, taken out of it.
export function lift(value: unknown, test: (vnode: Element) => boolean, out: Element[]): unknown {
  if (Array.isArray(value)) return value.map((item) => lift(item, test, out));
  if (!isValidElement(value)) return value;
  const vnode = value as unknown as Element;
  if (test(vnode)) {
    out.push(vnode);
    return null;
  }
  if (vnode.props.children === undefined) return vnode;
  return again(vnode, { ...vnode.props, children: lift(vnode.props.children, test, out) });
}

export function pack(value: unknown, nameOf: NameOf): unknown {
  if (typeof value === "string") return value.startsWith(TAG) ? TAG + value : value;
  if (Array.isArray(value)) return value.map((item) => pack(item, nameOf));
  if (isValidElement(value)) {
    const { type, props, key } = value as unknown as Element;
    const name =
      typeof type === "string" ? type : type === (Fragment as unknown) ? "" : `#${nameOf(type)}`;
    const packed = packAll(props, nameOf);
    return key === undefined || key === null ? [TAG, name, packed] : [TAG, name, packed, key];
  }
  if (isObject(value)) return packAll(value, nameOf);
  if (typeof value === "function" || typeof value === "object")
    if (value !== null)
      throw new Error(`light pages: this can't go to the browser: ${String(value)}`);
  return value;
}

const packAll = (props: Props, nameOf: NameOf) =>
  Object.fromEntries(Object.entries(props).map(([name, value]) => [name, pack(value, nameOf)]));

export type Components = Record<string, ComponentType<never>>;

export function unpack(value: unknown, components: Components): unknown {
  if (typeof value === "string") return value.startsWith(TAG) ? value.slice(1) : value;
  if (Array.isArray(value)) {
    if (value[0] !== TAG) return value.map((item) => unpack(item, components));
    const [, name, packed, key] = value as [string, string, Props, string | undefined];
    const props = unpackAll(packed, components);
    if (key !== undefined) props.key = key;
    if (!name.startsWith("#")) return h(name || (Fragment as never), props as never);
    const component = components[name.slice(1)];
    if (!component) throw new Error(`light pages: ${name} is not in this page's script`);
    return h(component as never, props as never);
  }
  return isObject(value) ? unpackAll(value, components) : value;
}

const unpackAll = (props: Props, components: Components): Props =>
  Object.fromEntries(
    Object.entries(props).map(([name, value]) => [name, unpack(value, components)]),
  );
