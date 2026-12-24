import type { Column, GetColumnData } from "drizzle-orm";

export type RowOf<T extends Record<string, Column>> = { [K in keyof T]: GetColumnData<T[K]> };
