import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { is, Table, getTableName } from "drizzle-orm";
import { getTableConfig } from "drizzle-orm/sqlite-core";
import * as schema from "@/server/db/schema";
const reference = JSON.parse(readFileSync("docs/shop-reference.json", "utf8"));
it("keeps the schema reference accurate without running the bundling exporter", () => {
  const tables = Object.values(schema)
    .filter((table) => is(table, Table))
    .map((table) => {
      const config = getTableConfig(table);
      return {
        name: config.name,
        columns: config.columns.map((column) => ({
          name: column.name,
          type: column.getSQLType(),
          nullable: !column.notNull,
          primaryKey: column.primary,
        })),
        foreignKeys: config.foreignKeys.map((key) => {
          const ref = key.reference();
          return {
            name: key.getName(),
            columns: ref.columns.map((column) => column.name),
            targetTable: getTableName(ref.foreignTable),
            targetColumns: ref.foreignColumns.map((column) => column.name),
            onDelete: key.onDelete,
            onUpdate: key.onUpdate,
          };
        }),
        indexes: config.indexes.map((index) => ({
          name: index.config.name,
          unique: index.config.unique,
          columns: index.config.columns.map((column) =>
            "name" in column ? column.name : "(expression)",
          ),
        })),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  expect(tables).toEqual(reference.tables);
  for (const [path, hash] of Object.entries(reference.schemaFiles))
    expect(createHash("sha256").update(readFileSync(path)).digest("hex")).toBe(
      hash,
    );
});
it("keeps canonical route URLs and relocated file paths accurate", () => {
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? files(join(dir, entry.name))
        : [join(dir, entry.name)],
    );
  const routes = files("src/app")
    .filter((path) => path.endsWith("/page.tsx"))
    .map((file) => {
      const parts = relative("src/app", file).split("/").slice(0, -1);
      return {
        file,
        path:
          "/" +
          parts
            .filter((part) => !/^\([^)]*\)$/.test(part))
            .map((part) => part.replace(/^\(\.\)/, ""))
            .join("/"),
        intercepted: parts.some((part) => /^\(\.\)/.test(part)),
      };
    })
    .sort((a, b) => a.path.localeCompare(b.path));
  expect(routes).toEqual(reference.routes);
  expect(new Set(routes.map((route) => route.path)).size).toBe(routes.length);
});
