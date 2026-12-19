CREATE TABLE `subscription_checkouts` (
	`owner` text PRIMARY KEY NOT NULL,
	`reference` text NOT NULL,
	`subscription_id` text,
	`url` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `subscription_checkouts_reference_unique` ON `subscription_checkouts` (`reference`);--> statement-breakpoint
CREATE UNIQUE INDEX `subscription_checkouts_subscription_id_unique` ON `subscription_checkouts` (`subscription_id`);
--> statement-breakpoint
DELETE FROM demo_profiles
WHERE version = 1 AND json_extract(body, '$.profile.name') = 'Alex Morgan'
  AND json_extract(body, '$.readings[0].id') = 'w0'
  AND json_extract(body, '$.checks[0].id') = 'demo-check'
  AND NOT EXISTS (SELECT 1 FROM verified_payments WHERE verified_payments.owner = demo_profiles.owner);
