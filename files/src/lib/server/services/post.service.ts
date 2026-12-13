import {
	db,
	posts,
	postCategories,
	postTags,
	postToTags,
	postComments,
	users
} from '$lib/server/db';
import { eq, and, desc, like, count, isNull, isNotNull, sql, inArray } from 'drizzle-orm';
import { logActivity } from '$lib/server/logger';
import { cacheGet, cacheSet, cacheDelPrefix } from '$lib/server/redis';
import { sanitizeRichHtml } from '$lib/server/utils/security';
import type { RequestEvent } from '@sveltejs/kit';
import { type WebsiteArchetype } from '$lib/config/prodiNavPresets';
import crypto from 'crypto';

export interface CreatePostInput {
	title: string;
	slug?: string;
	excerpt?: string;
	content: string;
	featuredImage?: string | null;
	categoryId?: string | null;
	tags?: string[];
	status?: 'draft' | 'published' | 'scheduled' | 'archived';
	visibility?: 'public' | 'private';
	allowComments?: boolean;
	publishedAt?: Date | string | null;
	metaTitle?: string | null;
	metaDescription?: string | null;
	metaKeywords?: string | null;
}

export interface UpdatePostInput extends Partial<CreatePostInput> {}

function slugify(text: string): string {
	return text
		.toString()
		.toLowerCase()
		.trim()
		.replace(/[\s\W-]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

let postTablesChecked = false;

export const postService = {
	/**
	 * Auto ensures that posts tables exist in database before queries run
	 */
	async autoEnsureTables(): Promise<void> {
		if (postTablesChecked) return;
		try {
			const [rows]: any = await db.execute(sql.raw("SHOW TABLES LIKE 'posts';"));
			const tableList = Array.isArray(rows) ? rows : (rows?.[0] ? [rows[0]] : []);
			if (tableList.length > 0) {
				postTablesChecked = true;
				return;
			}
			await this.installPluginTables();
			postTablesChecked = true;
		} catch (err) {
			console.warn('[PostService] Auto ensure tables warning:', err);
		}
	},

	/**
	 * Generates a unique slug for a post within a tenant
	 */
	async generateUniqueSlug(tenantId: string, baseText: string, excludePostId?: string): Promise<string> {
		await this.autoEnsureTables();
		let slug = slugify(baseText);
		if (!slug) slug = 'artikel-' + crypto.randomBytes(3).toString('hex');

		let candidate = slug;
		let iteration = 1;

		while (true) {
			const existing = await db.query.posts.findFirst({
				where: and(
					eq(posts.tenantId, tenantId),
					eq(posts.slug, candidate),
					excludePostId ? sql`${posts.id} != ${excludePostId}` : undefined
				),
				columns: { id: true }
			});

			if (!existing) {
				return candidate;
			}

			candidate = `${slug}-${iteration}`;
			iteration++;
		}
	},

	/**
	 * Lists posts for dashboard management
	 */
	async listPosts(
		tenantId: string,
		options: {
			status?: string;
			categoryId?: string;
			search?: string;
			page?: number;
			limit?: number;
		} = {}
	) {
		await this.autoEnsureTables();
		const page = Math.max(1, options.page || 1);
		const limit = Math.max(1, Math.min(100, options.limit || 15));
		const offset = (page - 1) * limit;

		const conditions = [
			eq(posts.tenantId, tenantId),
			isNull(posts.deletedAt)
		];

		if (options.status && options.status !== 'all') {
			conditions.push(eq(posts.status, options.status as any));
		}

		if (options.categoryId && options.categoryId !== 'all') {
			conditions.push(eq(posts.categoryId, options.categoryId));
		}

		if (options.search && options.search.trim()) {
			const q = `%${options.search.trim()}%`;
			conditions.push(
				sql`(${posts.title} LIKE ${q} OR ${posts.excerpt} LIKE ${q} OR ${posts.content} LIKE ${q})`
			);
		}

		const whereClause = and(...conditions);

		const [data, totalResult] = await Promise.all([
			db.query.posts.findMany({
				where: whereClause,
				orderBy: [desc(posts.createdAt)],
				limit,
				offset,
				with: {
					author: {
						columns: { id: true, name: true, email: true, avatarUrl: true }
					},
					category: {
						columns: { id: true, name: true, slug: true }
					},
					tags: {
						with: {
							tag: {
								columns: { id: true, name: true, slug: true }
							}
						}
					},
					comments: {
						columns: { id: true, status: true }
					}
				}
			}),
			db.select({ count: count() }).from(posts).where(whereClause)
		]);

		const total = totalResult[0]?.count || 0;

		const formatted = data.map((p) => ({
			...p,
			tags: p.tags.map((t) => t.tag),
			commentsCount: p.comments.length,
			approvedCommentsCount: p.comments.filter((c) => c.status === 'approved').length
		}));

		return {
			posts: formatted,
			total,
			page,
			limit,
			totalPages: Math.ceil(total / limit)
		};
	},

	/**
	 * Retrieves a single post by ID with all relations
	 */
	async getPostById(tenantId: string, id: string) {
		await this.autoEnsureTables();
		const post = await db.query.posts.findFirst({
			where: and(eq(posts.tenantId, tenantId), eq(posts.id, id), isNull(posts.deletedAt)),
			with: {
				author: {
					columns: { id: true, name: true, email: true, avatarUrl: true }
				},
				category: true,
				tags: {
					with: {
						tag: true
					}
				},
				comments: {
					orderBy: [desc(postComments.createdAt)],
					with: {
						author: {
							columns: { id: true, name: true, avatarUrl: true }
						}
					}
				}
			}
		});

		if (!post) return null;

		return {
			...post,
			tags: post.tags.map((t) => t.tag)
		};
	},

	/**
	 * Retrieves public posts for the tenant's public blog listing
	 */
	async getPublicPosts(
		tenantId: string,
		options: {
			categoryId?: string;
			categorySlug?: string;
			tagSlug?: string;
			search?: string;
			page?: number;
			limit?: number;
		} = {}
	) {
		await this.autoEnsureTables();
		const page = Math.max(1, options.page || 1);
		const limit = Math.max(1, Math.min(50, options.limit || 9));
		const offset = (page - 1) * limit;

		const cacheKey = `posts:public:${tenantId}:${page}:${limit}:${options.categoryId || ''}:${options.categorySlug || ''}:${options.tagSlug || ''}:${options.search || ''}`;
		const cached = await cacheGet<{ posts: any[]; total: number; page: number; limit: number; totalPages: number }>(cacheKey);
		if (cached) return cached;

		const now = new Date();
		const conditions = [
			eq(posts.tenantId, tenantId),
			eq(posts.status, 'published'),
			eq(posts.visibility, 'public'),
			isNull(posts.deletedAt),
			sql`(${posts.publishedAt} IS NULL OR ${posts.publishedAt} <= ${now})`
		];

		if (options.categoryId && options.categoryId !== 'all') {
			conditions.push(eq(posts.categoryId, options.categoryId));
		} else if (options.categorySlug) {
			const cat = await db.query.postCategories.findFirst({
				where: and(eq(postCategories.tenantId, tenantId), eq(postCategories.slug, options.categorySlug)),
				columns: { id: true }
			});
			if (cat) {
				conditions.push(eq(posts.categoryId, cat.id));
			} else {
				conditions.push(sql`1 = 0`);
			}
		}

		if (options.tagSlug && options.tagSlug.trim()) {
			const tag = await db.query.postTags.findFirst({
				where: and(eq(postTags.tenantId, tenantId), eq(postTags.slug, options.tagSlug.trim())),
				columns: { id: true }
			});
			if (tag) {
				const postTagRows = await db
					.select({ postId: postToTags.postId })
					.from(postToTags)
					.where(eq(postToTags.tagId, tag.id));
				const postIds = postTagRows.map((r) => r.postId);
				if (postIds.length > 0) {
					conditions.push(inArray(posts.id, postIds));
				} else {
					conditions.push(sql`1 = 0`);
				}
			} else {
				conditions.push(sql`1 = 0`);
			}
		}

		if (options.search && options.search.trim()) {
			const q = `%${options.search.trim()}%`;
			conditions.push(
				sql`(${posts.title} LIKE ${q} OR ${posts.excerpt} LIKE ${q} OR ${posts.content} LIKE ${q})`
			);
		}

		const whereClause = and(...conditions);

		const [data, totalResult] = await Promise.all([
			db.query.posts.findMany({
				where: whereClause,
				orderBy: [desc(sql`COALESCE(${posts.publishedAt}, ${posts.createdAt})`)],
				limit,
				offset,
				with: {
					author: {
						columns: { id: true, name: true, avatarUrl: true }
					},
					category: {
						columns: { id: true, name: true, slug: true }
					},
					tags: {
						with: {
							tag: {
								columns: { id: true, name: true, slug: true }
							}
						}
					},
					comments: {
						where: eq(postComments.status, 'approved'),
						columns: { id: true }
					}
				}
			}),
			db.select({ count: count() }).from(posts).where(whereClause)
		]);

		const total = totalResult[0]?.count || 0;

		const formatted = data.map((p) => {
			// Estimate reading time based on words count (200 words per minute)
			const plainText = p.content.replace(/<[^>]*>/g, '');
			const wordCount = plainText.split(/\s+/).filter(Boolean).length;
			const readingTime = Math.max(1, Math.ceil(wordCount / 200));

			return {
				id: p.id,
				title: p.title,
				slug: p.slug,
				excerpt: p.excerpt || plainText.slice(0, 160) + '...',
				featuredImage: p.featuredImage,
				publishedAt: p.publishedAt || p.createdAt,
				viewsCount: p.viewsCount,
				author: p.author,
				category: p.category,
				tags: p.tags.map((t) => t.tag),
				commentsCount: p.comments.length,
				readingTime
			};
		});

		const result = {
			posts: formatted,
			total,
			page,
			limit,
			totalPages: Math.ceil(total / limit)
		};

		await cacheSet(cacheKey, result, 120); // 2 minutes cache
		return result;
	},

	/**
	 * Retrieves a single published public post by its slug, incrementing views count
	 */
	async getPublicPostBySlug(tenantId: string, slug: string) {
		await this.autoEnsureTables();
		const now = new Date();
		const post = await db.query.posts.findFirst({
			where: and(
				eq(posts.tenantId, tenantId),
				eq(posts.slug, slug),
				eq(posts.status, 'published'),
				eq(posts.visibility, 'public'),
				isNull(posts.deletedAt),
				sql`(${posts.publishedAt} IS NULL OR ${posts.publishedAt} <= ${now})`
			),
			with: {
				author: {
					columns: { id: true, name: true, email: true, avatarUrl: true, bio: true }
				},
				category: true,
				tags: {
					with: {
						tag: true
					}
				}
			}
		});

		if (!post) return null;

		// Increment view count asynchronously
		db.update(posts)
			.set({ viewsCount: sql`${posts.viewsCount} + 1` })
			.where(and(eq(posts.tenantId, tenantId), eq(posts.id, post.id)))
			.catch((e) => console.error('Error incrementing post view count:', e));

		const plainText = post.content.replace(/<[^>]*>/g, '');
		const wordCount = plainText.split(/\s+/).filter(Boolean).length;
		const readingTime = Math.max(1, Math.ceil(wordCount / 200));

		return {
			...post,
			tags: post.tags.map((t) => t.tag),
			readingTime
		};
	},

	/**
	 * Creates a new post with tags, category, and audit trail
	 */
	async createPost(
		tenantId: string,
		authorId: string,
		data: CreatePostInput,
		event?: RequestEvent
	) {
		await this.autoEnsureTables();
		const id = crypto.randomUUID();
		const cleanSlug = await this.generateUniqueSlug(tenantId, data.slug || data.title);

		let parsedPublishedAt: Date | null = null;
		if (data.publishedAt) {
			parsedPublishedAt = new Date(data.publishedAt);
		}

		let finalStatus = data.status || 'draft';
		const now = new Date();

		// Auto-scheduling: if date is in the future, automatically schedule
		if (parsedPublishedAt && parsedPublishedAt > now && finalStatus === 'published') {
			finalStatus = 'scheduled';
		} else if (finalStatus === 'published' && !parsedPublishedAt) {
			parsedPublishedAt = now;
		}

		await db.insert(posts).values({
			id,
			tenantId,
			authorId,
			categoryId: data.categoryId || null,
			title: data.title.trim(),
			slug: cleanSlug,
			excerpt: data.excerpt ? data.excerpt.trim() : null,
			content: sanitizeRichHtml(data.content),
			featuredImage: data.featuredImage || null,
			status: finalStatus,
			visibility: data.visibility || 'public',
			allowComments: data.allowComments !== false,
			publishedAt: parsedPublishedAt,
			viewsCount: 0,
			metaTitle: data.metaTitle ? data.metaTitle.trim() : null,
			metaDescription: data.metaDescription ? data.metaDescription.trim() : null,
			metaKeywords: data.metaKeywords ? data.metaKeywords.trim() : null
		});

		// Process tags
		if (data.tags && data.tags.length > 0) {
			await this.syncPostTags(tenantId, id, data.tags);
		}

		await this.clearPostCaches(tenantId);

		if (event) {
			await logActivity({
				userId: authorId,
				action: 'posts.create',
				entity: 'post',
				details: `Membuat artikel baru: "${data.title}" (${cleanSlug})`,
				event
			});
		}

		return { success: true, id, slug: cleanSlug };
	},

	/**
	 * Updates an existing post
	 */
	async updatePost(
		tenantId: string,
		postId: string,
		data: UpdatePostInput,
		userId: string,
		event?: RequestEvent
	) {
		await this.autoEnsureTables();
		const existing = await db.query.posts.findFirst({
			where: and(eq(posts.tenantId, tenantId), eq(posts.id, postId)),
			columns: { id: true, title: true, slug: true, status: true }
		});

		if (!existing) {
			return { success: false, error: 'Artikel tidak ditemukan.' };
		}

		let cleanSlug = existing.slug;
		if (data.slug && data.slug !== existing.slug) {
			cleanSlug = await this.generateUniqueSlug(tenantId, data.slug, postId);
		}

		let parsedPublishedAt: Date | null | undefined = undefined;
		if (data.publishedAt !== undefined) {
			parsedPublishedAt = data.publishedAt ? new Date(data.publishedAt) : null;
		}

		let finalStatus = data.status || existing.status;
		const now = new Date();

		if (parsedPublishedAt && parsedPublishedAt > now && finalStatus === 'published') {
			finalStatus = 'scheduled';
		}

		await db
			.update(posts)
			.set({
				title: data.title !== undefined ? data.title.trim() : undefined,
				slug: cleanSlug,
				excerpt: data.excerpt !== undefined ? data.excerpt?.trim() : undefined,
				content: data.content !== undefined ? sanitizeRichHtml(data.content) : undefined,
				featuredImage: data.featuredImage !== undefined ? data.featuredImage : undefined,
				categoryId: data.categoryId !== undefined ? data.categoryId : undefined,
				status: finalStatus,
				visibility: data.visibility !== undefined ? data.visibility : undefined,
				allowComments: data.allowComments !== undefined ? data.allowComments : undefined,
				publishedAt: parsedPublishedAt,
				metaTitle: data.metaTitle !== undefined ? data.metaTitle?.trim() : undefined,
				metaDescription: data.metaDescription !== undefined ? data.metaDescription?.trim() : undefined,
				metaKeywords: data.metaKeywords !== undefined ? data.metaKeywords?.trim() : undefined,
				updatedAt: new Date()
			})
			.where(and(eq(posts.tenantId, tenantId), eq(posts.id, postId)));

		if (data.tags !== undefined) {
			await this.syncPostTags(tenantId, postId, data.tags);
		}

		await this.clearPostCaches(tenantId);

		if (event) {
			await logActivity({
				userId,
				action: 'posts.update',
				entity: 'post',
				details: `Memperbarui artikel "${data.title || existing.title}"`,
				event
			});
		}

		return { success: true, slug: cleanSlug };
	},

	/**
	 * Deletes a post
	 */
	async deletePost(tenantId: string, postId: string, userId: string, event?: RequestEvent) {
		await this.autoEnsureTables();
		const existing = await db.query.posts.findFirst({
			where: and(eq(posts.tenantId, tenantId), eq(posts.id, postId)),
			columns: { id: true, title: true }
		});

		if (!existing) {
			return { success: false, error: 'Artikel tidak ditemukan.' };
		}

		await db.delete(posts).where(and(eq(posts.tenantId, tenantId), eq(posts.id, postId)));
		await this.clearPostCaches(tenantId);

		if (event) {
			await logActivity({
				userId,
				action: 'posts.delete',
				entity: 'post',
				details: `Menghapus artikel "${existing.title}"`,
				event
			});
		}

		return { success: true };
	},

	/**
	 * Synchronizes tags for a post
	 */
	async syncPostTags(tenantId: string, postId: string, tagNames: string[]) {
		// Remove existing links
		await db.delete(postToTags).where(eq(postToTags.postId, postId));

		if (!tagNames || tagNames.length === 0) return;

		for (const raw of tagNames) {
			const cleanName = raw.trim();
			if (!cleanName) continue;
			const cleanSlug = slugify(cleanName);

			let tag = await db.query.postTags.findFirst({
				where: and(eq(postTags.tenantId, tenantId), eq(postTags.slug, cleanSlug)),
				columns: { id: true }
			});

			if (!tag) {
				const newId = crypto.randomUUID();
				await db.insert(postTags).values({
					id: newId,
					tenantId,
					name: cleanName,
					slug: cleanSlug
				});
				tag = { id: newId };
			}

			try {
				await db.insert(postToTags).values({
					postId,
					tagId: tag.id
				});
			} catch {
				// Ignore duplicates
			}
		}
	},

	// --- CATEGORIES ---

	async listCategories(tenantId: string) {
		await this.autoEnsureTables();
		const categories = await db.query.postCategories.findMany({
			where: eq(postCategories.tenantId, tenantId),
			orderBy: [desc(postCategories.createdAt)],
			with: {
				posts: {
					where: isNull(posts.deletedAt),
					columns: { id: true }
				}
			}
		});

		return categories.map((c) => ({
			id: c.id,
			name: c.name,
			slug: c.slug,
			description: c.description,
			createdAt: c.createdAt,
			postsCount: c.posts.length
		}));
	},

	async createCategory(
		tenantId: string,
		data: { name: string; slug?: string; description?: string },
		userId?: string,
		event?: RequestEvent
	) {
		await this.autoEnsureTables();
		const cleanName = data.name.trim();
		if (!cleanName) return { success: false, error: 'Nama kategori wajib diisi.' };

		let cleanSlug = slugify(data.slug || cleanName);
		if (!cleanSlug) cleanSlug = 'kategori-' + crypto.randomBytes(3).toString('hex');

		const existing = await db.query.postCategories.findFirst({
			where: and(eq(postCategories.tenantId, tenantId), eq(postCategories.slug, cleanSlug))
		});

		if (existing) {
			return { success: false, error: `Kategori dengan slug "${cleanSlug}" sudah ada.` };
		}

		const id = crypto.randomUUID();
		await db.insert(postCategories).values({
			id,
			tenantId,
			name: cleanName,
			slug: cleanSlug,
			description: data.description ? data.description.trim() : null
		});

		await this.clearPostCaches(tenantId);

		if (userId && event) {
			await logActivity({
				userId,
				action: 'posts.category_create',
				entity: 'post_category',
				details: `Membuat kategori baru: "${cleanName}" (${cleanSlug})`,
				event
			});
		}

		return { success: true, id, name: cleanName, slug: cleanSlug };
	},

	async deleteCategory(tenantId: string, categoryId: string, userId?: string, event?: RequestEvent) {
		const existing = await db.query.postCategories.findFirst({
			where: and(eq(postCategories.tenantId, tenantId), eq(postCategories.id, categoryId)),
			columns: { id: true, name: true }
		});

		if (!existing) {
			return { success: false, error: 'Kategori tidak ditemukan.' };
		}

		await db
			.delete(postCategories)
			.where(and(eq(postCategories.tenantId, tenantId), eq(postCategories.id, categoryId)));
		await this.clearPostCaches(tenantId);

		if (userId && event) {
			await logActivity({
				userId,
				action: 'posts.category_delete',
				entity: 'post_category',
				details: `Menghapus kategori "${existing.name}"`,
				event
			});
		}

		return { success: true };
	},

	/**
	 * Syncs default article/news categories tailored to the tenant's Website Archetype
	 */
	async syncDefaultCategories(
		tenantId: string,
		archetype: WebsiteArchetype = 'prodi',
		userId?: string,
		event?: RequestEvent
	): Promise<{ synced: number }> {
		await this.autoEnsureTables();

		const presets: Record<WebsiteArchetype, Array<{ name: string; slug: string; description: string }>> = {
			prodi: [
				{ name: 'Berita Akademik', slug: 'berita-akademik', description: 'Informasi kegiatan perkuliahan, praktikum, dan akademik Program Studi' },
				{ name: 'Prestasi Mahasiswa', slug: 'prestasi-mahasiswa', description: 'Capaian kejuaraan, lomba ilmiah, dan rekognisi mahasiswa' },
				{ name: 'Penelitian & PkM', slug: 'penelitian-pkm', description: 'Rilis kegiatan riset dosen/mahasiswa dan pengabdian kepada masyarakat' },
				{ name: 'Pengumuman Prodi', slug: 'pengumuman', description: 'Pengumuman resmi jadwal KRS, ujian, skripsi, dan beasiswa' },
				{ name: 'Agenda & Kuliah Tamu', slug: 'agenda-kampus', description: 'Liputan seminar, workshop, dan kuliah praktisi' }
			],
			fakultas: [
				{ name: 'Warta Fakultas', slug: 'warta-fakultas', description: 'Kabar utama dan kebijakan pimpinan Dekanat Fakultas' },
				{ name: 'Akademik & Yudisium', slug: 'akademik-yudisium', description: 'Informasi akademik lintas prodi, yudisium, dan wisuda' },
				{ name: 'Riset & Kerjasama MoU', slug: 'riset-kerjasama', description: 'Kolaborasi institusi, penandatanganan MoU/PKS, dan publikasi' },
				{ name: 'Kemahasiswaan & Alumni', slug: 'kemahasiswaan-alumni', description: 'Aktivitas BEM, DPM, HIMA, dan jejaring alumni' },
				{ name: 'Pengumuman Resmi', slug: 'pengumuman', description: 'Edaran resmi Dekanat dan Tata Usaha Fakultas' }
			],
			lembaga: [
				{ name: 'Pengumuman Resmi', slug: 'pengumuman', description: 'Edaran resmi, panggilan proposal, dan jadwal layanan unit' },
				{ name: 'Program & Kegiatan', slug: 'program-kegiatan', description: 'Dokumentasi pelaksanaan program kerja, pelatihan, dan audit/pendampingan' },
				{ name: 'Rilis Dokumen & Pedoman', slug: 'rilis-dokumen', description: 'Pembaruan buku panduan, SOP, dan instrumen kelembagaan' },
				{ name: 'Berita Unit', slug: 'berita-unit', description: 'Liputan aktivitas dan sinergi kelembagaan' }
			],
			event: [
				{ name: 'Rilis Panitia', slug: 'rilis-panitia', description: 'Berita resmi dan siaran pers dari panitia penyelenggara' },
				{ name: 'Informasi Peserta', slug: 'info-peserta', description: 'Panduan teknis, pengumuman tahapan, dan perubahan jadwal acara' },
				{ name: 'Profil Pembicara & Sesi', slug: 'pembicara-sesi', description: 'Sorotan topik utama dan profil narasumber kegiatan' },
				{ name: 'Dokumentasi Acara', slug: 'dokumentasi', description: 'Liputan berlangsungnya kegiatan dan galeri acara' }
			],
			corporate: [
				{ name: 'Berita Organisasi', slug: 'berita-organisasi', description: 'Kabar terbaru seputar kegiatan dan pencapaian organisasi' },
				{ name: 'Layanan & Program', slug: 'layanan-program', description: 'Sorotan layanan unggulan, proyek, dan portofolio' },
				{ name: 'Edukasi & Opini', slug: 'edukasi-opini', description: 'Artikel wawasan dan edukasi bagi masyarakat' },
				{ name: 'Pengumuman & Karir', slug: 'pengumuman-karir', description: 'Informasi resmi organisasi dan peluang rekrutmen' }
			],
			commerce: [
				{ name: 'Katalog & Produk Baru', slug: 'produk-baru', description: 'Ulasan produk terbaru di gerai dan katalog usaha' },
				{ name: 'Promo & Diskon', slug: 'promo-diskon', description: 'Informasi harga spesial, paket hemat, dan voucher belanja' },
				{ name: 'Kabar Mitra UMKM', slug: 'mitra-umkm', description: 'Kisah sukses supplier konsinyasi dan pemberdayaan UMKM' },
				{ name: 'Info Toko', slug: 'info-toko', description: 'Pengumuman jam operasional dan layanan pelanggan' }
			]
		};

		const targetList = presets[archetype] || presets.prodi;
		let synced = 0;

		for (const item of targetList) {
			const existing = await db.query.postCategories.findFirst({
				where: and(eq(postCategories.tenantId, tenantId), eq(postCategories.slug, item.slug)),
				columns: { id: true }
			});

			if (!existing) {
				await db.insert(postCategories).values({
					id: crypto.randomUUID(),
					tenantId,
					name: item.name,
					slug: item.slug,
					description: item.description
				});
				synced++;
			}
		}

		if (synced > 0) {
			await this.clearPostCaches(tenantId);
			if (userId && event) {
				await logActivity({
					userId,
					action: 'posts.category_sync_defaults',
					entity: 'post_category',
					details: `Menyinkronkan ${synced} kategori artikel standar (${archetype})`,
					event
				});
			}
		}

		return { synced };
	},

	// --- TAGS ---

	async listTags(tenantId: string) {
		await this.autoEnsureTables();
		const tags = await db.query.postTags.findMany({
			where: eq(postTags.tenantId, tenantId),
			orderBy: [desc(postTags.createdAt)],
			with: {
				posts: {
					columns: { postId: true }
				}
			}
		});

		return tags.map((t) => ({
			id: t.id,
			name: t.name,
			slug: t.slug,
			createdAt: t.createdAt,
			postsCount: t.posts.length
		}));
	},

	async createTag(tenantId: string, name: string) {
		const cleanName = name.trim();
		if (!cleanName) return { success: false, error: 'Nama tag wajib diisi.' };

		const cleanSlug = slugify(cleanName);
		const existing = await db.query.postTags.findFirst({
			where: and(eq(postTags.tenantId, tenantId), eq(postTags.slug, cleanSlug))
		});

		if (existing) return { success: true, tag: existing };

		const id = crypto.randomUUID();
		await db.insert(postTags).values({
			id,
			tenantId,
			name: cleanName,
			slug: cleanSlug
		});

		return { success: true, tag: { id, name: cleanName, slug: cleanSlug } };
	},

	// --- COMMENTS & DISCUSSION ENGINE ---

	/**
	 * Retrieves comments for a public post in nested tree format
	 */
	async getPostComments(tenantId: string, postId: string) {
		const allComments = await db.query.postComments.findMany({
			where: and(
				eq(postComments.tenantId, tenantId),
				eq(postComments.postId, postId),
				eq(postComments.status, 'approved')
			),
			orderBy: [desc(postComments.createdAt)],
			with: {
				author: {
					columns: { id: true, name: true, avatarUrl: true }
				}
			}
		});

		// Build nested replies tree
		const map = new Map<string, any>();
		const rootComments: any[] = [];

		for (const c of allComments) {
			map.set(c.id, { ...c, replies: [] });
		}

		for (const c of allComments) {
			const commentObj = map.get(c.id);
			if (c.parentId && map.has(c.parentId)) {
				map.get(c.parentId).replies.push(commentObj);
			} else {
				rootComments.push(commentObj);
			}
		}

		return rootComments;
	},

	/**
	 * Creates a new comment from a public visitor or authenticated user
	 */
	async createComment(
		tenantId: string,
		data: {
			postId: string;
			parentId?: string | null;
			userId?: string | null;
			authorName: string;
			authorEmail?: string | null;
			content: string;
			ipAddress?: string | null;
			userAgent?: string | null;
		}
	) {
		const post = await db.query.posts.findFirst({
			where: and(eq(posts.tenantId, tenantId), eq(posts.id, data.postId)),
			columns: { id: true, allowComments: true }
		});

		if (!post) {
			return { success: false, error: 'Artikel tidak ditemukan.' };
		}

		if (!post.allowComments) {
			return { success: false, error: 'Komentar dinonaktifkan untuk artikel ini.' };
		}

		const cleanContent = data.content.trim();
		if (!cleanContent || cleanContent.length < 2) {
			return { success: false, error: 'Isi komentar terlalu pendek.' };
		}

		const cleanName = data.authorName.trim();
		const cleanEmail = (data.authorEmail || '').trim().toLowerCase() || 'anonymous@example.com';

		if (!cleanName) return { success: false, error: 'Nama wajib diisi.' };
		if (data.authorEmail && !cleanEmail.includes('@')) return { success: false, error: 'Email tidak valid.' };

		const id = crypto.randomUUID();

		await db.insert(postComments).values({
			id,
			tenantId,
			postId: data.postId,
			parentId: data.parentId || null,
			userId: data.userId || null,
			authorName: cleanName,
			authorEmail: cleanEmail,
			content: cleanContent,
			status: 'approved', // Auto-approved by default for modern community speed
			ipAddress: data.ipAddress || null,
			userAgent: data.userAgent || null
		});

		await this.clearPostCaches(tenantId);

		return { success: true, id };
	},

	/**
	 * Lists all comments for admin moderation panel
	 */
	async listAllComments(
		tenantId: string,
		options: {
			status?: string;
			search?: string;
			page?: number;
			limit?: number;
		} = {}
	) {
		await this.autoEnsureTables();
		const page = Math.max(1, options.page || 1);
		const limit = Math.max(1, Math.min(100, options.limit || 20));
		const offset = (page - 1) * limit;

		const conditions = [eq(postComments.tenantId, tenantId)];

		if (options.status && options.status !== 'all') {
			conditions.push(eq(postComments.status, options.status as any));
		}

		if (options.search && options.search.trim()) {
			const q = `%${options.search.trim()}%`;
			conditions.push(
				sql`(${postComments.authorName} LIKE ${q} OR ${postComments.authorEmail} LIKE ${q} OR ${postComments.content} LIKE ${q})`
			);
		}

		const whereClause = and(...conditions);

		const [data, totalResult] = await Promise.all([
			db.query.postComments.findMany({
				where: whereClause,
				orderBy: [desc(postComments.createdAt)],
				limit,
				offset,
				with: {
					post: {
						columns: { id: true, title: true, slug: true }
					}
				}
			}),
			db.select({ count: count() }).from(postComments).where(whereClause)
		]);

		const total = totalResult[0]?.count || 0;

		return {
			comments: data,
			total,
			page,
			limit,
			totalPages: Math.ceil(total / limit)
		};
	},

	/**
	 * Updates a comment's moderation status
	 */
	async updateCommentStatus(
		tenantId: string,
		commentId: string,
		status: 'approved' | 'pending' | 'spam' | 'trash',
		userId: string,
		event?: RequestEvent
	) {
		await db
			.update(postComments)
			.set({ status, updatedAt: new Date() })
			.where(and(eq(postComments.tenantId, tenantId), eq(postComments.id, commentId)));

		await this.clearPostCaches(tenantId);

		if (event) {
			await logActivity({
				userId,
				action: 'comments.moderate',
				entity: 'post_comment',
				details: `Mengubah status komentar menjadi ${status}`,
				event
			});
		}

		return { success: true };
	},

	/**
	 * Permanently deletes a comment
	 */
	async deleteComment(tenantId: string, commentId: string, userId: string, event?: RequestEvent) {
		await db
			.delete(postComments)
			.where(and(eq(postComments.tenantId, tenantId), eq(postComments.id, commentId)));

		await this.clearPostCaches(tenantId);

		if (event) {
			await logActivity({
				userId,
				action: 'comments.delete',
				entity: 'post_comment',
				details: `Menghapus komentar secara permanen`,
				event
			});
		}

		return { success: true };
	},

	// --- STATS & COUNTS ---

	async getPostStats(tenantId: string) {
		await this.autoEnsureTables();
		const [totalP, pubP, draftP, schedP, totalV, pendingC] = await Promise.all([
			db.select({ count: count() }).from(posts).where(and(eq(posts.tenantId, tenantId), isNull(posts.deletedAt))),
			db.select({ count: count() }).from(posts).where(and(eq(posts.tenantId, tenantId), eq(posts.status, 'published'), isNull(posts.deletedAt))),
			db.select({ count: count() }).from(posts).where(and(eq(posts.tenantId, tenantId), eq(posts.status, 'draft'), isNull(posts.deletedAt))),
			db.select({ count: count() }).from(posts).where(and(eq(posts.tenantId, tenantId), eq(posts.status, 'scheduled'), isNull(posts.deletedAt))),
			db.select({ totalViews: sql<number>`COALESCE(SUM(${posts.viewsCount}), 0)` }).from(posts).where(and(eq(posts.tenantId, tenantId), isNull(posts.deletedAt))),
			db.select({ count: count() }).from(postComments).where(and(eq(postComments.tenantId, tenantId), eq(postComments.status, 'pending')))
		]);

		return {
			total: totalP[0]?.count || 0,
			published: pubP[0]?.count || 0,
			drafts: draftP[0]?.count || 0,
			scheduled: schedP[0]?.count || 0,
			totalViews: Number(totalV[0]?.totalViews || 0),
			pendingComments: pendingC[0]?.count || 0
		};
	},

	async clearPostCaches(tenantId: string) {
		// Invalidate public listing cache tags
		await cacheDelPrefix(`posts:public:${tenantId}:`);
	},

	/**
	 * Install Plugin Tables (DDL runner for Posts & CMS)
	 */
	async installPluginTables(): Promise<void> {
		await db.execute(sql.raw(`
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
				KEY \`idx_categories_tenant_slug\` (\`tenant_id\`, \`slug\`),
				CONSTRAINT \`fk_post_categories_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`));

		await db.execute(sql.raw(`
			CREATE TABLE IF NOT EXISTS \`post_tags\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`name\` varchar(100) NOT NULL,
				\`slug\` varchar(100) NOT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_tags_tenant\` (\`tenant_id\`),
				KEY \`idx_tags_tenant_slug\` (\`tenant_id\`, \`slug\`),
				CONSTRAINT \`fk_post_tags_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`));

		await db.execute(sql.raw(`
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
				KEY \`idx_posts_category\` (\`category_id\`),
				CONSTRAINT \`fk_posts_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`fk_posts_author\` FOREIGN KEY (\`author_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`fk_posts_category\` FOREIGN KEY (\`category_id\`) REFERENCES \`post_categories\` (\`id\`) ON DELETE SET NULL
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`));

		await db.execute(sql.raw(`
			CREATE TABLE IF NOT EXISTS \`post_to_tags\` (
				\`post_id\` varchar(36) NOT NULL,
				\`tag_id\` varchar(36) NOT NULL,
				PRIMARY KEY (\`post_id\`, \`tag_id\`),
				CONSTRAINT \`fk_pt_post\` FOREIGN KEY (\`post_id\`) REFERENCES \`posts\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`fk_pt_tag\` FOREIGN KEY (\`tag_id\`) REFERENCES \`post_tags\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`));

		await db.execute(sql.raw(`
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
				KEY \`idx_comments_status\` (\`status\`),
				CONSTRAINT \`fk_comments_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`fk_comments_post\` FOREIGN KEY (\`post_id\`) REFERENCES \`posts\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`fk_comments_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`));
	},

	/**
	 * Uninstall Plugin Tables
	 */
	async uninstallPluginTables(purgeData = false): Promise<void> {
		if (purgeData) {
			await db.execute(sql`DROP TABLE IF EXISTS \`post_comments\`;`);
			await db.execute(sql`DROP TABLE IF EXISTS \`post_to_tags\`;`);
			await db.execute(sql`DROP TABLE IF EXISTS \`posts\`;`);
			await db.execute(sql`DROP TABLE IF EXISTS \`post_tags\`;`);
			await db.execute(sql`DROP TABLE IF EXISTS \`post_categories\`;`);
		}
	}
};
