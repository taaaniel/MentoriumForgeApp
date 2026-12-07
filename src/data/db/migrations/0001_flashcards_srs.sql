CREATE TABLE `review_items` (
	`id` text PRIMARY KEY NOT NULL,
	`flashcard_id` text NOT NULL,
	`kind` text NOT NULL,
	`ordinal` integer DEFAULT 0 NOT NULL,
	`state` text NOT NULL,
	`due_at` text NOT NULL,
	`stability` real NOT NULL,
	`stability_fast` real NOT NULL,
	`difficulty` real NOT NULL,
	`scheduled_days` real NOT NULL,
	`learning_step` integer NOT NULL,
	`reps` integer NOT NULL,
	`lapses` integer NOT NULL,
	`last_review_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`flashcard_id`) REFERENCES `flashcards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `review_items_card_kind_ordinal_uq` ON `review_items` (`flashcard_id`,`kind`,`ordinal`);--> statement-breakpoint
CREATE INDEX `review_items_state_due_idx` ON `review_items` (`state`,`due_at`);--> statement-breakpoint
CREATE TABLE `review_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`review_item_id` text NOT NULL,
	`flashcard_id` text NOT NULL,
	`rating` text NOT NULL,
	`reviewed_at` text NOT NULL,
	`duration_ms` integer,
	`elapsed_days` real NOT NULL,
	`prior` text NOT NULL,
	`state_after` text NOT NULL,
	`due_after` text NOT NULL,
	`scheduled_days_after` real NOT NULL,
	FOREIGN KEY (`flashcard_id`) REFERENCES `flashcards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `review_logs_reviewed_idx` ON `review_logs` (`reviewed_at`);--> statement-breakpoint
CREATE INDEX `review_logs_item_idx` ON `review_logs` (`review_item_id`);--> statement-breakpoint
CREATE INDEX `review_logs_card_idx` ON `review_logs` (`flashcard_id`);--> statement-breakpoint
CREATE TABLE `srs_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`desired_retention` real NOT NULL,
	`daily_new_limit` integer NOT NULL,
	`daily_review_limit` integer NOT NULL,
	`maximum_interval_days` integer NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `flashcards` ADD `code_language` text;