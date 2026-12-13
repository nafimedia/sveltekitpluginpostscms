CREATE TABLE IF NOT EXISTS `post_categories` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`name` varchar(100) NOT NULL,
				`slug` varchar(100) NOT NULL,
				`description` text DEFAULT NULL,
				`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `idx_categories_tenant` (`tenant_id`),
				KEY `idx_categories_tenant_slug` (`tenant_id`, `slug`)
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `post_tags` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`name` varchar(100) NOT NULL,
				`slug` varchar(100) NOT NULL,
				`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `idx_tags_tenant` (`tenant_id`),
				KEY `idx_tags_tenant_slug` (`tenant_id`, `slug`)
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `posts` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`author_id` varchar(36) NOT NULL,
				`category_id` varchar(36) DEFAULT NULL,
				`title` varchar(255) NOT NULL,
				`slug` varchar(255) NOT NULL,
				`excerpt` text DEFAULT NULL,
				`content` longtext NOT NULL,
				`featured_image` varchar(500) DEFAULT NULL,
				`status` enum('draft','published','scheduled','archived') NOT NULL DEFAULT 'draft',
				`visibility` enum('public','private') NOT NULL DEFAULT 'public',
				`allow_comments` boolean NOT NULL DEFAULT true,
				`published_at` timestamp NULL DEFAULT NULL,
				`views_count` int NOT NULL DEFAULT 0,
				`meta_title` varchar(255) DEFAULT NULL,
				`meta_description` text DEFAULT NULL,
				`meta_keywords` text DEFAULT NULL,
				`deleted_at` timestamp NULL DEFAULT NULL,
				`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `idx_posts_tenant` (`tenant_id`),
				KEY `idx_posts_tenant_slug` (`tenant_id`, `slug`),
				KEY `idx_posts_tenant_status` (`tenant_id`, `status`),
				KEY `idx_posts_author` (`author_id`),
				KEY `idx_posts_category` (`category_id`)
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `post_to_tags` (
				`post_id` varchar(36) NOT NULL,
				`tag_id` varchar(36) NOT NULL,
				PRIMARY KEY (`post_id`, `tag_id`),
				KEY `idx_pt_tag` (`tag_id`)
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `post_comments` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`post_id` varchar(36) NOT NULL,
				`parent_id` varchar(36) DEFAULT NULL,
				`user_id` varchar(36) DEFAULT NULL,
				`author_name` varchar(100) NOT NULL,
				`author_email` varchar(255) NOT NULL,
				`content` text NOT NULL,
				`status` enum('approved','pending','spam','trash') NOT NULL DEFAULT 'approved',
				`ip_address` varchar(45) DEFAULT NULL,
				`user_agent` text DEFAULT NULL,
				`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `idx_comments_tenant` (`tenant_id`),
				KEY `idx_comments_post` (`post_id`),
				KEY `idx_comments_status` (`status`)
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `post_categories` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`name` varchar(100) NOT NULL,
				`slug` varchar(100) NOT NULL,
				`description` text DEFAULT NULL,
				`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `idx_categories_tenant` (`tenant_id`),
				KEY `idx_categories_tenant_slug` (`tenant_id`, `slug`),
				CONSTRAINT `fk_post_categories_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `post_tags` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`name` varchar(100) NOT NULL,
				`slug` varchar(100) NOT NULL,
				`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `idx_tags_tenant` (`tenant_id`),
				KEY `idx_tags_tenant_slug` (`tenant_id`, `slug`),
				CONSTRAINT `fk_post_tags_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `posts` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`author_id` varchar(36) NOT NULL,
				`category_id` varchar(36) DEFAULT NULL,
				`title` varchar(255) NOT NULL,
				`slug` varchar(255) NOT NULL,
				`excerpt` text DEFAULT NULL,
				`content` longtext NOT NULL,
				`featured_image` varchar(500) DEFAULT NULL,
				`status` enum('draft','published','scheduled','archived') NOT NULL DEFAULT 'draft',
				`visibility` enum('public','private') NOT NULL DEFAULT 'public',
				`allow_comments` boolean NOT NULL DEFAULT true,
				`published_at` timestamp NULL DEFAULT NULL,
				`views_count` int NOT NULL DEFAULT 0,
				`meta_title` varchar(255) DEFAULT NULL,
				`meta_description` text DEFAULT NULL,
				`meta_keywords` text DEFAULT NULL,
				`deleted_at` timestamp NULL DEFAULT NULL,
				`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `idx_posts_tenant` (`tenant_id`),
				KEY `idx_posts_tenant_slug` (`tenant_id`, `slug`),
				KEY `idx_posts_tenant_status` (`tenant_id`, `status`),
				KEY `idx_posts_author` (`author_id`),
				KEY `idx_posts_category` (`category_id`),
				CONSTRAINT `fk_posts_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE,
				CONSTRAINT `fk_posts_author` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
				CONSTRAINT `fk_posts_category` FOREIGN KEY (`category_id`) REFERENCES `post_categories` (`id`) ON DELETE SET NULL
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `post_to_tags` (
				`post_id` varchar(36) NOT NULL,
				`tag_id` varchar(36) NOT NULL,
				PRIMARY KEY (`post_id`, `tag_id`),
				CONSTRAINT `fk_pt_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`) ON DELETE CASCADE,
				CONSTRAINT `fk_pt_tag` FOREIGN KEY (`tag_id`) REFERENCES `post_tags` (`id`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `post_comments` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`post_id` varchar(36) NOT NULL,
				`parent_id` varchar(36) DEFAULT NULL,
				`user_id` varchar(36) DEFAULT NULL,
				`author_name` varchar(100) NOT NULL,
				`author_email` varchar(255) NOT NULL,
				`content` text NOT NULL,
				`status` enum('approved','pending','spam','trash') NOT NULL DEFAULT 'approved',
				`ip_address` varchar(45) DEFAULT NULL,
				`user_agent` text DEFAULT NULL,
				`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `idx_comments_tenant` (`tenant_id`),
				KEY `idx_comments_post` (`post_id`),
				KEY `idx_comments_status` (`status`),
				CONSTRAINT `fk_comments_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE,
				CONSTRAINT `fk_comments_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`) ON DELETE CASCADE,
				CONSTRAINT `fk_comments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;