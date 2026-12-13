import { error, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { postService } from '$lib/server/services/post.service';
import { moduleService } from '$lib/server/services/module.service';
import { tenantService } from '$lib/server/services/tenant.service';

export const load: PageServerLoad = async ({ locals, params }) => {
	const tenantId = tenantService.getEffectiveTenantId(locals);

	if (!(await moduleService.isModuleInstalled('posts')) || !(await moduleService.isModuleActive('posts', tenantId))) {
		throw error(404, 'Halaman blog tidak tersedia.');
	}

	const post = await postService.getPublicPostBySlug(tenantId, params.slug);
	if (!post) {
		throw error(404, 'Artikel tidak ditemukan.');
	}

	const comments = await postService.getPostComments(tenantId, post.id);

	return {
		post,
		comments,
		currentUser: locals.user
			? {
					id: locals.user.id,
					name: locals.user.name,
					email: locals.user.email,
					avatarUrl: locals.user.avatarUrl
				}
			: null
	};
};

export const actions: Actions = {
	addComment: async (event) => {
		const tenantId = tenantService.getEffectiveTenantId(event.locals);
		if (!(await moduleService.isModuleActive('posts', tenantId))) {
			return fail(403, { error: 'Modul artikel dinonaktifkan.' });
		}

		const formData = await event.request.formData();
		const postId = formData.get('postId')?.toString().trim();
		const parentId = formData.get('parentId')?.toString().trim() || null;
		const content = formData.get('content')?.toString().trim();

		let authorName = formData.get('authorName')?.toString().trim() || '';
		let authorEmail = formData.get('authorEmail')?.toString().trim() || '';
		let userId: string | null = null;

		if (event.locals.user) {
			authorName = event.locals.user.name;
			authorEmail = event.locals.user.email;
			userId = event.locals.user.id;
		}

		if (!postId || !content || !authorName) {
			return fail(400, { error: 'Nama dan isi komentar wajib diisi.' });
		}

		const ipAddress = event.getClientAddress ? event.getClientAddress() : null;
		const userAgent = event.request.headers.get('user-agent');

		const result = await postService.createComment(tenantId, {
			postId,
			parentId,
			authorName,
			authorEmail: authorEmail || null,
			content,
			userId,
			ipAddress,
			userAgent
		});

		if (!result.success) {
			return fail(400, { error: result.error });
		}

		return { success: true, id: result.id };
	}
};
