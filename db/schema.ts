import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

// Each signed-in demo owns an independent, versioned snapshot.
export const demos = sqliteTable("demo_profiles", {
  owner: text("owner").primaryKey(),
  version: integer("version").notNull(),
  body: text("body").notNull(),
});
