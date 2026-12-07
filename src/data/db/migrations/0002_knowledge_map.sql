CREATE TABLE `knowledge_ratings` (
	`id` text PRIMARY KEY NOT NULL,
	`topic_id` text NOT NULL,
	`conversation_id` text,
	`score` integer NOT NULL,
	`source` text NOT NULL,
	`note` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`topic_id`) REFERENCES `knowledge_topics`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `knowledge_ratings_topic_idx` ON `knowledge_ratings` (`topic_id`);--> statement-breakpoint
CREATE TABLE `knowledge_topics` (
	`id` text PRIMARY KEY NOT NULL,
	`parent_id` text,
	`name` text NOT NULL,
	`path` text NOT NULL,
	`mastery` integer NOT NULL,
	`next_review_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`parent_id`) REFERENCES `knowledge_topics`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `knowledge_topics_parent_idx` ON `knowledge_topics` (`parent_id`);