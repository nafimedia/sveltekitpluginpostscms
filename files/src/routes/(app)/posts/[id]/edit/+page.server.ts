import { error, redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { postService } from '$lib/server/services/post.service';
import { moduleService } from '$lib/server/services/module.service';
import { tenantService } from '$lib/server/services/tenant.service';
import { requirePermission } from '$lib/server/services/rbac.service';

export const load: PageServerLoad = async ({ locals, params }) => {
	const tenantId = tenantService.getEffectiveTenantId(locals);

	const isEn = locals.locale === 'en';
	if (!(await moduleService.isModuleInstalled('posts'))) {
		throw error(
			403,
			isEn
				? 'Posts & CMS plugin is not installed on this system. Please install it from Plugin Settings.'
				: 'Plugin Artikel & Blog belum dipasang di sistem ini. Harap pasang terlebih dahulu melalui menu Pengaturan Plugin.'
		);
	}

	if (!(await moduleService.isModuleActive('posts', tenantId))) {
		throw error(
			403,
			isEn
				? 'Posts & CMS module is currently disabled by System Administrator.'
				: 'Modul Artikel & Post sedang dinonaktifkan oleh Administrator Sistem.'
		);
	}

	if (!locals.user) {
		throw redirect(303, '/login');
	}
	if (!(await requirePermission(locals.user.role, 'posts.edit'))) {
		throw error(403, 'Akses ditolak: Anda tidak memiliki izin mengubah artikel.');
	}

	const [post, categories, tags] = await Promise.all([
		postService.getPostById(tenantId, params.id),
		postService.listCategories(tenantId),
		postService.listTags(tenantId)
	]);

	if (!post) {
		throw error(404, 'Artikel tidak ditemukan.');
	}

	return {
		post,
		categories,
		tags,
		user: locals.user
	};
};

export const actions: Actions = {
	update: async (event) => {
		const tenantId = tenantService.getEffectiveTenantId(event.locals);
		if (!(await moduleService.isModuleActive('posts', tenantId))) {
			return fail(403, { error: 'Modul dinonaktifkan.' });
		}
		if (!event.locals.user) {
			return fail(401, { error: 'Harap masuk terlebih dahulu.' });
		}
		if (!(await requirePermission(event.locals.user.role, 'posts.edit'))) {
			return fail(403, { error: 'Akses ditolak: Anda tidak memiliki izin mengubah artikel.' });
		}

		const formData = await event.request.formData();
		const title = formData.get('title')?.toString().trim();
		const slug = formData.get('slug')?.toString().trim() || undefined;
		const content = formData.get('content')?.toString() || '';
		const excerpt = formData.get('excerpt')?.toString().trim() || undefined;
		const featuredImage = formData.get('featuredImage')?.toString().trim() || null;
		const categoryId = formData.get('categoryId')?.toString().trim() || null;
		const rawTags = formData.get('tags')?.toString().trim() || '';
		const status = (formData.get('status')?.toString() || 'draft') as 'draft' | 'published' | 'scheduled' | 'archived';
		const manualDateStr = formData.get('publishedAt')?.toString().trim();
		const allowComments = formData.get('allowComments') === 'on' || formData.get('allowComments') === 'true';
		const metaTitle = formData.get('metaTitle')?.toString().trim() || null;
		const metaDescription = formData.get('metaDescription')?.toString().trim() || null;

		if (!title) {
			return fail(400, { error: 'Judul artikel wajib diisi.' });
		}

		let publishedAt: Date | null = null;
		if (manualDateStr) {
			publishedAt = new Date(manualDateStr);
			if (isNaN(publishedAt.getTime())) {
				publishedAt = null;
			}
		}

		const tagNames = rawTags
			? rawTags.split(',').map((t) => t.trim()).filter(Boolean)
			: [];

		const result = await postService.updatePost(
			tenantId,
			event.params.id,
			{
				title,
				slug,
				content,
				excerpt,
				featuredImage,
				categoryId,
				status,
				publishedAt,
				allowComments,
				metaTitle,
				metaDescription,
				tags: tagNames
			},
			event.locals.user.id,
			event
		);

		if (!result.success) {
			return fail(400, { error: result.error });
		}

		return { success: true, message: 'Artikel berhasil diperbarui.' };
	},

	delete: async (event) => {
		const tenantId = tenantService.getEffectiveTenantId(event.locals);
		if (!event.locals.user) {
			return fail(401, { error: 'Harap masuk terlebih dahulu.' });
		}
		if (!(await requirePermission(event.locals.user.role, 'posts.delete'))) {
			return fail(403, { error: 'Akses ditolak: Anda tidak memiliki izin menghapus artikel.' });
		}

		const result = await postService.deletePost(tenantId, event.params.id, event.locals.user.id, event);
		if (!result.success) {
			return fail(400, { error: result.error });
		}

		throw redirect(303, '/posts');
	},

	quickCategory: async (event) => {
		const tenantId = tenantService.getEffectiveTenantId(event.locals);
		if (!event.locals.user) {
			return fail(401, { error: 'Harap masuk terlebih dahulu.' });
		}
		if (!(await requirePermission(event.locals.user.role, 'posts.edit'))) {
			return fail(403, { error: 'Akses ditolak: Anda tidak memiliki izin menambahkan kategori.' });
		}
		const formData = await event.request.formData();
		const name = formData.get('name')?.toString().trim();
		const description = formData.get('description')?.toString().trim();

		if (!name) {
			return fail(400, { error: 'Nama kategori diperlukan.' });
		}

		const result = await postService.createCategory(tenantId, {
			name,
			description
		});

		if (!result.success) {
			return fail(400, { error: result.error });
		}

		return {
			success: true,
			category: {
				id: result.id,
				name: result.name,
				slug: result.slug
			}
		};
	}
};
