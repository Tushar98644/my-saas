import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

// Every PGlite that runs the migrations must load the extensions they create.
export const PGLITE_EXTENSIONS = { pg_trgm };
