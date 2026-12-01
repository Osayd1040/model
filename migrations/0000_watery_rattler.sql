CREATE TABLE `admin_roles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`granted_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `portfolio_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`object_prefix` text NOT NULL,
	`position` integer NOT NULL,
	`approved` integer DEFAULT false NOT NULL,
	`bytes` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `talent_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portfolio_assets_object_prefix_unique` ON `portfolio_assets` (`object_prefix`);--> statement-breakpoint
CREATE INDEX `assets_profile_order` ON `portfolio_assets` (`profile_id`,`position`,`id`);--> statement-breakpoint
CREATE TABLE `admin_audit` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text NOT NULL,
	`action` text NOT NULL,
	`profile_id` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `cities` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `talent_contacts` (
	`profile_id` text PRIMARY KEY NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`whatsapp` text DEFAULT '' NOT NULL,
	`email` text DEFAULT '' NOT NULL,
	`instagram` text DEFAULT '' NOT NULL,
	`tiktok` text DEFAULT '' NOT NULL,
	`other` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `talent_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `talent_private` (
	`profile_id` text PRIMARY KEY NOT NULL,
	`birth_date` text NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `talent_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `private_birth` ON `talent_private` (`birth_date`);--> statement-breakpoint
CREATE TABLE `talent_specialties` (
	`profile_id` text NOT NULL,
	`specialty_id` text NOT NULL,
	PRIMARY KEY(`profile_id`, `specialty_id`),
	FOREIGN KEY (`profile_id`) REFERENCES `talent_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`specialty_id`) REFERENCES `specialties`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `specialty_lookup` ON `talent_specialties` (`specialty_id`,`profile_id`);--> statement-breakpoint
CREATE TABLE `talent_tags` (
	`profile_id` text NOT NULL,
	`tag_id` text NOT NULL,
	PRIMARY KEY(`profile_id`, `tag_id`),
	FOREIGN KEY (`profile_id`) REFERENCES `talent_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `tag_lookup` ON `talent_tags` (`tag_id`,`profile_id`);--> statement-breakpoint
CREATE TABLE `talent_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`legacy_id` text,
	`name` text NOT NULL,
	`search_name` text NOT NULL,
	`bio` text DEFAULT '' NOT NULL,
	`city_id` text NOT NULL,
	`gender` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`height_cm` real,
	`weight_kg` real,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`city_id`) REFERENCES `cities`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `talent_profiles_legacy_id_unique` ON `talent_profiles` (`legacy_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_owner` ON `talent_profiles` (`owner_id`);--> statement-breakpoint
CREATE INDEX `profiles_directory` ON `talent_profiles` (`status`,`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `profiles_search` ON `talent_profiles` (`status`,`search_name`);--> statement-breakpoint
CREATE INDEX `profiles_filters` ON `talent_profiles` (`status`,`city_id`,`gender`,`created_at`,`id`);--> statement-breakpoint
CREATE TABLE `specialties` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tags` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL
);
