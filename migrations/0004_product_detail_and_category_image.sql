ALTER TABLE `categories` ADD `image` text;--> statement-breakpoint
ALTER TABLE `products` ADD `detail` text DEFAULT '{}' NOT NULL;