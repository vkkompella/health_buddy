CREATE TABLE `verified_payments` (
	`payment_id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`amount_paise` integer NOT NULL,
	`currency` text NOT NULL,
	`paid_at` text NOT NULL,
	`subscription_id` text,
	`period_start` text,
	`period_end` text
);
