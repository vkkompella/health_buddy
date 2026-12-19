CREATE TABLE `activation_codes` (
	`owner` text PRIMARY KEY NOT NULL,
	`digest` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `activation_codes_digest_unique` ON `activation_codes` (`digest`);