CREATE TABLE `activity` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`ref_id` text,
	`minutes` integer NOT NULL,
	`day` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `activity_day_idx` ON `activity` (`day`);--> statement-breakpoint
CREATE TABLE `agents` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`instructions` text NOT NULL,
	`provider_id` text,
	`model` text,
	`voice` text,
	`language` text NOT NULL,
	`difficulty` text NOT NULL,
	`session_minutes` integer NOT NULL,
	`goals` text NOT NULL,
	`grading_rules` text NOT NULL,
	`use_global_memory` integer NOT NULL,
	`skill_ids` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`archived_at` text,
	FOREIGN KEY (`provider_id`) REFERENCES `ai_providers`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `agents_archived_idx` ON `agents` (`archived_at`);--> statement-breakpoint
CREATE TABLE `ai_providers` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`base_url` text NOT NULL,
	`default_model` text NOT NULL,
	`params` text NOT NULL,
	`is_default` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ai_providers_single_default` ON `ai_providers` (`is_default`) WHERE "ai_providers"."is_default" = 1;--> statement-breakpoint
CREATE TABLE `app_skill_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`skill_id` text NOT NULL,
	`version` integer NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`instructions` text NOT NULL,
	`metadata` text NOT NULL,
	`is_active` integer NOT NULL,
	`built_in` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`superseded_at` text NOT NULL,
	FOREIGN KEY (`skill_id`) REFERENCES `app_skills`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `app_skill_versions_skill_version_uq` ON `app_skill_versions` (`skill_id`,`version`);--> statement-breakpoint
CREATE TABLE `app_skills` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`instructions` text NOT NULL,
	`metadata` text NOT NULL,
	`version` integer NOT NULL,
	`is_active` integer NOT NULL,
	`built_in` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `app_skills_slug_unique` ON `app_skills` (`slug`);--> statement-breakpoint
CREATE TABLE `conversations` (
	`id` text PRIMARY KEY NOT NULL,
	`agent_id` text NOT NULL,
	`mode` text NOT NULL,
	`status` text NOT NULL,
	`title` text NOT NULL,
	`started_at` text NOT NULL,
	`ended_at` text,
	`duration_sec` integer DEFAULT 0 NOT NULL,
	`user_comment` text,
	`lesson_plan_id` text
);
--> statement-breakpoint
CREATE INDEX `conversations_agent_status_idx` ON `conversations` (`agent_id`,`status`,`started_at`);--> statement-breakpoint
CREATE INDEX `conversations_started_idx` ON `conversations` (`started_at`);--> statement-breakpoint
CREATE TABLE `decks` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`parent_id` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`parent_id`) REFERENCES `decks`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `decks_parent_idx` ON `decks` (`parent_id`);--> statement-breakpoint
CREATE TABLE `flashcards` (
	`id` text PRIMARY KEY NOT NULL,
	`deck_id` text NOT NULL,
	`type` text NOT NULL,
	`front` text NOT NULL,
	`back` text NOT NULL,
	`tags` text NOT NULL,
	`status` text NOT NULL,
	`source_conversation_id` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`deck_id`) REFERENCES `decks`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`source_conversation_id`) REFERENCES `conversations`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `flashcards_deck_status_idx` ON `flashcards` (`deck_id`,`status`);--> statement-breakpoint
CREATE TABLE `goals` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`horizon` text NOT NULL,
	`status` text NOT NULL,
	`source` text NOT NULL,
	`agent_id` text,
	`due_date` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`agent_id`) REFERENCES `agents`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `goals_status_idx` ON `goals` (`status`);--> statement-breakpoint
CREATE TABLE `habits` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`agent_id` text,
	`kind` text NOT NULL,
	`target_minutes` integer NOT NULL,
	`is_active` integer NOT NULL,
	`reminder_time` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`agent_id`) REFERENCES `agents`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `lesson_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`agent_id` text NOT NULL,
	`source_conversation_id` text,
	`focus` text NOT NULL,
	`topics` text NOT NULL,
	`forced_topics` text NOT NULL,
	`notes` text NOT NULL,
	`created_at` text NOT NULL,
	`consumed_at` text,
	FOREIGN KEY (`agent_id`) REFERENCES `agents`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`source_conversation_id`) REFERENCES `conversations`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `lesson_plans_agent_pending_idx` ON `lesson_plans` (`agent_id`,`consumed_at`,`created_at`);--> statement-breakpoint
CREATE TABLE `memory_items` (
	`id` text PRIMARY KEY NOT NULL,
	`scope` text NOT NULL,
	`agent_id` text,
	`conversation_id` text,
	`kind` text NOT NULL,
	`content` text NOT NULL,
	`importance` integer NOT NULL,
	`pinned` integer NOT NULL,
	`locked` integer NOT NULL,
	`status` text NOT NULL,
	`source` text NOT NULL,
	`occurrences` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `memory_scope_agent_status_idx` ON `memory_items` (`scope`,`agent_id`,`status`);--> statement-breakpoint
CREATE INDEX `memory_agent_idx` ON `memory_items` (`agent_id`);--> statement-breakpoint
CREATE INDEX `memory_conversation_idx` ON `memory_items` (`conversation_id`);--> statement-breakpoint
CREATE TABLE `messages` (
	`id` text PRIMARY KEY NOT NULL,
	`conversation_id` text NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`status` text NOT NULL,
	`error` text,
	`user_comment` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `messages_conversation_created_idx` ON `messages` (`conversation_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `profile` (
	`id` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`locale` text NOT NULL,
	`theme_preference` text NOT NULL,
	`learning_goals` text NOT NULL,
	`onboarding_completed_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `session_feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`conversation_id` text NOT NULL,
	`original` text NOT NULL,
	`edited` text,
	`user_comment` text,
	`decisions` text NOT NULL,
	`model` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_feedback_conversation_uq` ON `session_feedback` (`conversation_id`);--> statement-breakpoint
CREATE INDEX `session_feedback_created_idx` ON `session_feedback` (`created_at`);