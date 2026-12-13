import { error, redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { postService } from '$lib/server/services/post.service';
import { moduleService } from '$lib/server/services/module.service';
import { tenantService } from '$lib/server/services/tenant.service';
import { requirePermission } from '$lib/server/services/rbac.service';

export const load: PageServerLoad = async ({ locals, url }) => {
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
	if (!(await requirePermission(locals.user.role, 'posts.view'))) {
		throw error(403, 'Akses ditolak: Anda tidak memiliki izin melihat daftar artikel.');
	}

	const statusParam = url.searchParams.get('status');
	const validStatus = ['draft', 'published', 'scheduled', 'archived'].includes(statusParam || '')
		? (statusParam as 'draft' | 'published' | 'scheduled' | 'archived')
		: undefined;

	const categoryId = url.searchParams.get('category') || undefined;
	const search = url.searchParams.get('q') || undefined;
	const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));

	const [postsData, stats, categories] = await Promise.all([
		postService.listPosts(tenantId, {
			status: validStatus,
			categoryId,
			search,
			page,
			limit: 15
		}),
		postService.getPostStats(tenantId),
		postService.listCategories(tenantId)
	]);

	return {
		posts: postsData.posts,
		pagination: {
			total: postsData.total,
			page: postsData.page,
			limit: postsData.limit,
			totalPages: postsData.totalPages
		},
		stats,
		categories,
		filters: {
			status: statusParam || 'all',
			category: categoryId || '',
			search: search || ''
		}
	};
};

export const actions: Actions = {
	delete: async (event) => {
		const tenantId = tenantService.getEffectiveTenantId(event.locals);
		if (!(await moduleService.isModuleActive('posts', tenantId))) {
			return fail(403, { error: 'Modul dinonaktifkan.' });
		}
		if (!event.locals.user) {
			return fail(401, { error: 'Harap masuk terlebih dahulu.' });
		}
		if (!(await requirePermission(event.locals.user.role, 'posts.delete'))) {
			return fail(403, { error: 'Akses ditolak: Anda tidak memiliki izin menghapus artikel.' });
		}

		const formData = await event.request.formData();
		const id = formData.get('id')?.toString();

		if (!id) {
			return fail(400, { error: 'ID post diperlukan.' });
		}

		const result = await postService.deletePost(tenantId, id, event.locals.user.id, event);
		if (!result.success) {
			return fail(400, { error: result.error });
		}

		return { success: true, message: 'Artikel berhasil dihapus.' };
	},

	updateStatus: async (event) => {
		const tenantId = tenantService.getEffectiveTenantId(event.locals);
		if (!(await moduleService.isModuleActive('posts', tenantId))) {
			return fail(403, { error: 'Modul dinonaktifkan.' });
		}
		if (!event.locals.user) {
			return fail(401, { error: 'Harap masuk terlebih dahulu.' });
		}

		const formData = await event.request.formData();
		const id = formData.get('id')?.toString();
		const status = formData.get('status')?.toString() as 'draft' | 'published' | 'scheduled' | 'archived';

		if (!id || !status) {
			return fail(400, { error: 'Parameter tidak lengkap.' });
		}

		const perm = status === 'published' || status === 'scheduled' ? 'posts.publish' : 'posts.edit';
		if (!(await requirePermission(event.locals.user.role, perm))) {
			return fail(403, { error: 'Akses ditolak: Anda tidak memiliki izin mengubah status publikasi artikel.' });
		}

		const result = await postService.updatePost(tenantId, id, { status }, event.locals.user.id, event);
		if (!result.success) {
			return fail(400, { error: result.error });
		}

		return { success: true, message: `Status artikel diubah menjadi ${status}.` };
	}
};
