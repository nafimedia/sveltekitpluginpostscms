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
	if (!(await requirePermission(locals.user.role, 'posts.comments_moderate'))) {
		throw error(403, 'Akses ditolak: Anda tidak memiliki izin memoderasi komentar.');
	}

	const statusParam = url.searchParams.get('status');
	const validStatus = ['pending', 'approved', 'spam', 'trash'].includes(statusParam || '')
		? (statusParam as 'pending' | 'approved' | 'spam' | 'trash')
		: undefined;

	const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));

	const commentsData = await postService.listAllComments(tenantId, {
		status: validStatus,
		page,
		limit: 20
	});

	return {
		comments: commentsData.comments,
		pagination: {
			total: commentsData.total,
			page: commentsData.page,
			limit: commentsData.limit,
			totalPages: commentsData.totalPages
		},
		currentStatus: statusParam || 'all'
	};
};

export const actions: Actions = {
	updateStatus: async (event) => {
		const tenantId = tenantService.getEffectiveTenantId(event.locals);
		if (!event.locals.user) {
			return fail(401, { error: 'Harap masuk terlebih dahulu.' });
		}
		if (!(await requirePermission(event.locals.user.role, 'posts.comments_moderate'))) {
			return fail(403, { error: 'Akses ditolak: Anda tidak memiliki izin memoderasi komentar.' });
		}

		const formData = await event.request.formData();
		const id = formData.get('id')?.toString();
		const status = formData.get('status')?.toString() as 'approved' | 'pending' | 'spam' | 'trash';

		if (!id || !status) {
			return fail(400, { error: 'Data tidak lengkap.' });
		}

		const result = await postService.updateCommentStatus(tenantId, id, status, event.locals.user.id, event);
		if (!result.success) {
			return fail(400, { error: 'Gagal memperbarui status komentar.' });
		}

		return { success: true, message: `Status komentar diubah ke ${status}.` };
	},

	delete: async (event) => {
		const tenantId = tenantService.getEffectiveTenantId(event.locals);
		if (!event.locals.user) {
			return fail(401, { error: 'Harap masuk terlebih dahulu.' });
		}
		if (!(await requirePermission(event.locals.user.role, 'posts.comments_moderate'))) {
			return fail(403, { error: 'Akses ditolak: Anda tidak memiliki izin memoderasi komentar.' });
		}

		const formData = await event.request.formData();
		const id = formData.get('id')?.toString();

		if (!id) {
			return fail(400, { error: 'ID komentar diperlukan.' });
		}

		const result = await postService.deleteComment(tenantId, id, event.locals.user.id, event);
		if (!result.success) {
			return fail(400, { error: 'Gagal menghapus komentar.' });
		}

		return { success: true, message: 'Komentar dihapus permanen.' };
	}
};
