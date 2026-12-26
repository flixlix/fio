import {
  bigint,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core"
import { users } from "./auth-schema"

export const memberRoles = ["owner", "editor"] as const
export const opSources = ["editor", "import", "ai"] as const
export const shareVisibilities = ["full", "public"] as const

export type MemberRole = (typeof memberRoles)[number]
export type OpSource = (typeof opSources)[number]
export type ShareVisibility = (typeof shareVisibilities)[number]

const createdAt = timestamp("created_at", { withTimezone: true })
  .notNull()
  .defaultNow()

export const sites = pgTable("sites", {
  id: text("id").primaryKey(),
  doc: jsonb("doc").notNull(),
  version: integer("version").notNull(),
  createdAt,
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const siteMembers = pgTable(
  "site_members",
  {
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: memberRoles }).notNull(),
    createdAt,
  },
  (table) => [
    primaryKey({ columns: [table.siteId, table.userId] }),
    index("site_members_user_id_idx").on(table.userId),
  ]
)

export const siteOps = pgTable(
  "site_ops",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    ops: jsonb("ops").notNull(),
    actorId: text("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    source: text("source", { enum: opSources }).notNull(),
    clientMutationId: text("client_mutation_id").notNull(),
    createdAt,
  },
  (table) => [
    unique("site_ops_site_version_key").on(table.siteId, table.version),
    unique("site_ops_site_mutation_key").on(
      table.siteId,
      table.clientMutationId
    ),
  ]
)

export const shareLinks = pgTable(
  "share_links",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    visibility: text("visibility", { enum: shareVisibilities }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt,
  },
  (table) => [index("share_links_site_id_idx").on(table.siteId)]
)

export const siteInvites = pgTable(
  "site_invites",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: text("role", { enum: memberRoles }).notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt,
  },
  (table) => [index("site_invites_site_id_idx").on(table.siteId)]
)

function monthlyCounts(name: string) {
  return pgTable(
    name,
    {
      userId: text("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
      month: text("month").notNull(),
      count: integer("count").notNull(),
    },
    (table) => [primaryKey({ columns: [table.userId, table.month] })]
  )
}

export const photoReadings = monthlyCounts("photo_readings")
export const labelTranslations = monthlyCounts("label_translations")
