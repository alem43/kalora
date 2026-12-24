CREATE TABLE `__new_food_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`food_name` text NOT NULL,
	`calories` integer NOT NULL,
	`user_id` text NOT NULL REFERENCES users(id),
	`quantity` integer NOT NULL,
	`protein` integer NOT NULL,
	`carbs` integer NOT NULL,
	`fat` integer NOT NULL,
	`meal_type` text NOT NULL,
	`logged_at` integer NOT NULL,
	`fiber` integer,
	`sugar` integer
);
--> statement-breakpoint
INSERT INTO `__new_food_logs`(`id`,`food_name`,`calories`,`user_id`,`quantity`,`protein`,`carbs`,`fat`,`meal_type`,`logged_at`,`fiber`,`sugar`) SELECT `id`,`food_name`,`calories`,`user_id`,`quantity`,`protein`,`carbs`,`fat`,`meal_type`,`logged_at`,`fiber`,`sugar` FROM `food_logs`;
--> statement-breakpoint
INSERT INTO sqlite_sequence (name, seq) SELECT '__new_food_logs', seq FROM sqlite_sequence WHERE name = 'food_logs' AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = '__new_food_logs');
--> statement-breakpoint
UPDATE sqlite_sequence SET seq = (SELECT MAX(seq) FROM sqlite_sequence WHERE name IN ('food_logs', '__new_food_logs')) WHERE name = '__new_food_logs';
--> statement-breakpoint
DROP TABLE `food_logs`;
--> statement-breakpoint
ALTER TABLE `__new_food_logs` RENAME TO `food_logs`;
--> statement-breakpoint
CREATE INDEX `food_logs_user_id_idx` ON `food_logs` (`user_id`);
