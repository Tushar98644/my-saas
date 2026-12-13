// Vitest and Bun in development ask for the dev runtime; it is the same string renderer.
export * from "./jsx-runtime";
export { jsx as jsxDEV } from "./jsx-runtime";
