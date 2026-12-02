import {
  sqliteTable,
  text,
  integer,
  real,
  index,
  primaryKey,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  createdAt: integer("created_at").notNull(),
});
export const cities = sqliteTable("cities", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
});
export const specialties = sqliteTable("specialties", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
});
export const profiles = sqliteTable(
  "talent_profiles",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id),
    legacyId: text("legacy_id").unique(),
    name: text("name").notNull(),
    searchName: text("search_name").notNull(),
    bio: text("bio").notNull().default(""),
    cityId: text("city_id")
      .notNull()
      .references(() => cities.id),
    gender: text("gender", { enum: ["male", "female"] }).notNull(),
    status: text("status", {
      enum: ["draft", "pending", "published", "rejected"],
    })
      .notNull()
      .default("draft"),
    heightCm: real("height_cm"),
    weightKg: real("weight_kg"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
    version: integer("version").notNull().default(1),
    availability: text("availability", { enum: ["available", "busy"] })
      .notNull()
      .default("busy"),
    avatarAssetId: text("avatar_asset_id"),
    viewCount: integer("view_count").notNull().default(0),
  },
  (t) => [
    uniqueIndex("profiles_owner").on(t.ownerId),
    index("profiles_directory").on(t.status, t.createdAt, t.id),
    index("profiles_search").on(t.status, t.searchName),
    index("profiles_filters").on(
      t.status,
      t.cityId,
      t.gender,
      t.createdAt,
      t.id,
    ),
  ],
);
export const privateDetails = sqliteTable(
  "talent_private",
  {
    profileId: text("profile_id")
      .primaryKey()
      .references(() => profiles.id, { onDelete: "cascade" }),
    birthDate: text("birth_date").notNull(),
  },
  (t) => [index("private_birth").on(t.birthDate)],
);
export const contacts = sqliteTable("talent_contacts", {
  profileId: text("profile_id")
    .primaryKey()
    .references(() => profiles.id, { onDelete: "cascade" }),
  phone: text("phone").notNull().default(""),
  whatsapp: text("whatsapp").notNull().default(""),
  email: text("email").notNull().default(""),
  instagram: text("instagram").notNull().default(""),
  tiktok: text("tiktok").notNull().default(""),
  other: text("other").notNull().default(""),
});
export const profileSpecialties = sqliteTable(
  "talent_specialties",
  {
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    specialtyId: text("specialty_id")
      .notNull()
      .references(() => specialties.id),
  },
  (t) => [
    primaryKey({ columns: [t.profileId, t.specialtyId] }),
    index("specialty_lookup").on(t.specialtyId, t.profileId),
  ],
);
export const tags = sqliteTable("tags", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["skill", "hobby"] }).notNull(),
});
export const profileTags = sqliteTable(
  "talent_tags",
  {
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    tagId: text("tag_id")
      .notNull()
      .references(() => tags.id),
  },
  (t) => [
    primaryKey({ columns: [t.profileId, t.tagId] }),
    index("tag_lookup").on(t.tagId, t.profileId),
  ],
);
export const assets = sqliteTable(
  "portfolio_assets",
  {
    id: text("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    objectPrefix: text("object_prefix").notNull().unique(),
    position: integer("position").notNull(),
    approved: integer("approved", { mode: "boolean" }).notNull().default(false),
    bytes: integer("bytes").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("assets_profile_order").on(t.profileId, t.position, t.id)],
);
export const adminRoles = sqliteTable("admin_roles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id),
  grantedAt: integer("granted_at").notNull(),
});
export const audit = sqliteTable("admin_audit", {
  id: text("id").primaryKey(),
  actorId: text("actor_id").notNull(),
  action: text("action").notNull(),
  profileId: text("profile_id").notNull(),
  createdAt: integer("created_at").notNull(),
});
