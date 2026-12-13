import mysql from 'mysql2/promise';
import * as dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

async function migrate() {
	const dbUrl = process.env.DATABASE_URL || 'mysql://root:@localhost:3306/sveltekit';
	const urlObj = new URL(dbUrl);
	const dbName = urlObj.pathname.replace(/^\//, '') || 'sveltekit';
	const host = urlObj.hostname === 'localhost' ? '127.0.0.1' : urlObj.hostname;

	const connection = await mysql.createConnection({
		host,
		port: Number(urlObj.port) || 3306,
		user: urlObj.username || 'root',
		password: urlObj.password || '',
		database: dbName
	});
	try {
		console.log('Connected to MySQL, ensuring posts and comments tables exist...');

		// 1. Post Categories
		await connection.query(`
			CREATE TABLE IF NOT EXISTS \`post_categories\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`name\` varchar(100) NOT NULL,
				\`slug\` varchar(100) NOT NULL,
				\`description\` text DEFAULT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_categories_tenant\` (\`tenant_id\`),
				KEY \`idx_categories_tenant_slug\` (\`tenant_id\`, \`slug\`)
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
		console.log('Table post_categories ready.');

		// 2. Post Tags
		await connection.query(`
			CREATE TABLE IF NOT EXISTS \`post_tags\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`name\` varchar(100) NOT NULL,
				\`slug\` varchar(100) NOT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_tags_tenant\` (\`tenant_id\`),
				KEY \`idx_tags_tenant_slug\` (\`tenant_id\`, \`slug\`)
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
		console.log('Table post_tags ready.');

		// 3. Posts Table
		await connection.query(`
			CREATE TABLE IF NOT EXISTS \`posts\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`author_id\` varchar(36) NOT NULL,
				\`category_id\` varchar(36) DEFAULT NULL,
				\`title\` varchar(255) NOT NULL,
				\`slug\` varchar(255) NOT NULL,
				\`excerpt\` text DEFAULT NULL,
				\`content\` longtext NOT NULL,
				\`featured_image\` varchar(500) DEFAULT NULL,
				\`status\` enum('draft','published','scheduled','archived') NOT NULL DEFAULT 'draft',
				\`visibility\` enum('public','private') NOT NULL DEFAULT 'public',
				\`allow_comments\` boolean NOT NULL DEFAULT true,
				\`published_at\` timestamp NULL DEFAULT NULL,
				\`views_count\` int NOT NULL DEFAULT 0,
				\`meta_title\` varchar(255) DEFAULT NULL,
				\`meta_description\` text DEFAULT NULL,
				\`meta_keywords\` text DEFAULT NULL,
				\`deleted_at\` timestamp NULL DEFAULT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_posts_tenant\` (\`tenant_id\`),
				KEY \`idx_posts_tenant_slug\` (\`tenant_id\`, \`slug\`),
				KEY \`idx_posts_tenant_status\` (\`tenant_id\`, \`status\`),
				KEY \`idx_posts_author\` (\`author_id\`),
				KEY \`idx_posts_category\` (\`category_id\`)
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
		console.log('Table posts ready.');

		// 4. Post To Tags Junction
		await connection.query(`
			CREATE TABLE IF NOT EXISTS \`post_to_tags\` (
				\`post_id\` varchar(36) NOT NULL,
				\`tag_id\` varchar(36) NOT NULL,
				PRIMARY KEY (\`post_id\`, \`tag_id\`),
				KEY \`idx_pt_tag\` (\`tag_id\`)
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
		console.log('Table post_to_tags ready.');

		// 5. Post Comments Table
		await connection.query(`
			CREATE TABLE IF NOT EXISTS \`post_comments\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`post_id\` varchar(36) NOT NULL,
				\`parent_id\` varchar(36) DEFAULT NULL,
				\`user_id\` varchar(36) DEFAULT NULL,
				\`author_name\` varchar(100) NOT NULL,
				\`author_email\` varchar(255) NOT NULL,
				\`content\` text NOT NULL,
				\`status\` enum('approved','pending','spam','trash') NOT NULL DEFAULT 'approved',
				\`ip_address\` varchar(45) DEFAULT NULL,
				\`user_agent\` text DEFAULT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_comments_tenant\` (\`tenant_id\`),
				KEY \`idx_comments_post\` (\`post_id\`),
				KEY \`idx_comments_status\` (\`status\`)
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
		console.log('Table post_comments ready.');

		// 6. Register Module in system_modules
		await connection.query(`
			INSERT INTO \`system_modules\` (\`id\`, \`slug\`, \`name\`, \`description\`, \`version\`, \`icon\`, \`route\`, \`is_core\`, \`is_enabled\`, \`order\`)
			VALUES (UUID(), 'posts', 'Artikel & Blog (Posts)', 'Sistem manajemen konten dan blog publik multi-tenant dengan editor visual terpadu', '1.1.0', 'FileText', '/posts', 0, 1, 3)
			ON DUPLICATE KEY UPDATE
				\`name\` = VALUES(\`name\`),
				\`description\` = VALUES(\`description\`),
				\`version\` = VALUES(\`version\`),
				\`icon\` = VALUES(\`icon\`),
				\`route\` = VALUES(\`route\`),
				\`is_enabled\` = 1;
		`);
		console.log('Module posts registered in system_modules.');

		// 7. Seed Initial Data for default tenant
		const [tenants] = await connection.query<mysql.RowDataPacket[]>(
			"SELECT id FROM tenants WHERE id = 'tenant-default' OR slug = 'default' LIMIT 1;"
		);
		const defaultTenantId = tenants.length > 0 ? String(tenants[0].id) : 'tenant-default';

		const [users] = await connection.query<mysql.RowDataPacket[]>('SELECT id FROM users LIMIT 1;');
		const defaultUserId = users.length > 0 ? String(users[0].id) : null;

		// Default Category
		const categoryId = crypto.randomUUID();
		await connection.query(`
			INSERT IGNORE INTO \`post_categories\` (\`id\`, \`tenant_id\`, \`name\`, \`slug\`, \`description\`)
			VALUES (?, ?, 'Teknologi & Bisnis', 'teknologi-bisnis', 'Wawasan terkini seputar transformasi digital, arsitektur software, dan pertumbuhan bisnis modern.');
		`, [categoryId, defaultTenantId]);

		// Default Tag
		const tagId = crypto.randomUUID();
		await connection.query(`
			INSERT IGNORE INTO \`post_tags\` (\`id\`, \`tenant_id\`, \`name\`, \`slug\`)
			VALUES (?, ?, 'SaaS', 'saas');
		`, [tagId, defaultTenantId]);

		// Initial Post
		if (defaultUserId) {
			const postId = crypto.randomUUID();
			const now = new Date();
			await connection.query(`
				INSERT IGNORE INTO \`posts\` (
					\`id\`, \`tenant_id\`, \`author_id\`, \`category_id\`, \`title\`, \`slug\`, \`excerpt\`, \`content\`,
					\`featured_image\`, \`status\`, \`visibility\`, \`allow_comments\`, \`published_at\`, \`views_count\`,
					\`meta_title\`, \`meta_description\`
				) VALUES (
					?, ?, ?, ?,
					'Selamat Datang di Portal Publik SaaS Multi-Tenant Kami',
					'selamat-datang-di-portal-publik-saas',
					'Pelajari bagaimana platform enterprise ini memberikan kendali penuh manajemen ruang kerja, konten mandiri, dan skalabilitas tak terbatas.',
					'<h2>Membangun Masa Depan Ekosistem Digital Terintegrasi</h2><p>Selamat datang di postingan perdana platform kami! Melalui modul <strong>Artikel & Publikasi Konten</strong> ini, setiap organisasi penyewa (tenant) memiliki ruang publik eksklusif untuk mempublikasikan artikel, pengumuman produk, dan edukasi bagi audiens mereka.</p><blockquote><p>"Konten berkualitas adalah jembatan terkuat antara solusi teknologi canggih dan kepercayaan pelanggan."</p></blockquote><h3>Fitur Utama yang Tersedia:</h3><ul><li><strong>Editor Visual WYSIWYG:</strong> Menulis semudah di aplikasi pengolah kata dengan output HTML terstruktur dan cepat.</li><li><strong>Diskusi & Komentar Bertingkat:</strong> Membangun interaksi aktif dengan pembaca melalui moderasi komentar terpusat.</li><li><strong>Optimasi SEO Instan:</strong> Google Search preview, meta tags otomatis, dan canonical URL untuk setiap postingan.</li></ul><p>Silakan tinggalkan tanggapan atau komentar Anda di bawah ini untuk memulai diskusi!</p>',
					'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
					'published', 'public', 1, ?, 15,
					'Selamat Datang di Portal Publik SaaS Multi-Tenant',
					'Platform enterprise multi-tenant terintegrasi dengan sistem CMS publikasi konten dan blog mandiri.'
				);
			`, [postId, defaultTenantId, defaultUserId, categoryId, now]);

			// Link tag
			await connection.query(`
				INSERT IGNORE INTO \`post_to_tags\` (\`post_id\`, \`tag_id\`) VALUES (?, ?);
			`, [postId, tagId]);

			// Sample Comment
			await connection.query(`
				INSERT IGNORE INTO \`post_comments\` (
					\`id\`, \`tenant_id\`, \`post_id\`, \`author_name\`, \`author_email\`, \`content\`, \`status\`
				) VALUES (
					UUID(), ?, ?, 'Budi Santoso', 'budi@example.com',
					'Artikel yang sangat informatif dan desain antarmukanya sangat bersih! Saya menantikan pembaruan berikutnya.',
					'approved'
				);
			`, [defaultTenantId, postId]);

			console.log('Sample initial post and comment seeded successfully.');
		}

		console.log('Posts migration completed successfully!');
	} finally {
		await connection.end();
	}
}

migrate().catch((err) => {
	console.error('Migration error:', err);
	process.exit(1);
});
