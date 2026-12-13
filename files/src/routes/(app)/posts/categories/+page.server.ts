import { error, redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { postService } from '$lib/server/services/post.service';
import { moduleService } from '$lib/server/services/module.service';
import { tenantService } from '$lib/server/services/tenant.service';
import { requirePermission } from '$lib/server/services/rbac.service';
import { ARCHETYPE_METADATA, type WebsiteArchetype } from '$lib/config/prodiNavPresets';

export const load: PageServerLoad = async ({ locals }) => {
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
		throw error(403, 'Akses ditolak: Anda tidak memiliki izin melihat kategori.');
	}

	const categories = await postService.listCategories(tenantId);

	return {
		categories
	};
};

export const actions: Actions = {
	create: async (event) => {
		const tenantId = tenantService.getEffectiveTenantId(event.locals);
		if (!(await moduleService.isModuleActive('posts', tenantId))) {
			return fail(403, { error: 'Modul dinonaktifkan.' });
		}
		if (!event.locals.user) {
			return fail(401, { error: 'Harap masuk terlebih dahulu.' });
		}
		if (!(await requirePermission(event.locals.user.role, 'posts.edit'))) {
			return fail(403, { error: 'Akses ditolak: Anda tidak memiliki izin mengelola kategori artikel.' });
		}

		const formData = await event.request.formData();
		const name = formData.get('name')?.toString().trim();
		const slug = formData.get('slug')?.toString().trim() || undefined;
		const description = formData.get('description')?.toString().trim() || undefined;

		if (!name) {
			return fail(400, { error: 'Nama kategori wajib diisi.' });
		}

		const result = await postService.createCategory(
			tenantId,
			{
				name,
				slug,
				description
			},
			event.locals.user.id,
			event
		);

		if (!result.success) {
			return fail(400, { error: result.error });
		}

		return { success: true, message: 'Kategori berhasil ditambahkan.' };
	},

	delete: async (event) => {
		const tenantId = tenantService.getEffectiveTenantId(event.locals);
		if (!event.locals.user) {
			return fail(401, { error: 'Harap masuk terlebih dahulu.' });
		}
		if (!(await requirePermission(event.locals.user.role, 'posts.edit'))) {
			return fail(403, { error: 'Akses ditolak: Anda tidak memiliki izin mengelola kategori artikel.' });
		}

		const formData = await event.request.formData();
		const id = formData.get('id')?.toString();

		if (!id) {
			return fail(400, { error: 'ID kategori diperlukan.' });
		}

		const result = await postService.deleteCategory(tenantId, id, event.locals.user.id, event);
		if (!result.success) {
			return fail(400, { error: 'Gagal menghapus kategori.' });
		}

		return { success: true, message: 'Kategori berhasil dihapus.' };
	},

	syncDefaults: async (event) => {
		const tenantId = tenantService.getEffectiveTenantId(event.locals);
		if (!event.locals.user) {
			return fail(401, { error: 'Harap masuk terlebih dahulu.' });
		}
		if (!(await requirePermission(event.locals.user.role, 'posts.edit'))) {
			return fail(403, { error: 'Akses ditolak: Anda tidak memiliki izin mengelola kategori artikel.' });
		}

		const formData = await event.request.formData().catch(() => new FormData());
		const rawArch = (formData.get('archetype')?.toString() || 'prodi') as WebsiteArchetype;
		const archetype: WebsiteArchetype = ARCHETYPE_METADATA[rawArch] ? rawArch : 'prodi';

		try {
			const res = await postService.syncDefaultCategories(
				tenantId,
				archetype,
				event.locals.user.id,
				event
			);
			const meta = ARCHETYPE_METADATA[archetype];
			return {
				success: true,
				synced: res.synced,
				message: `Berhasil menyinkronkan ${res.synced} kategori standar ${meta.shortLabel}.`
			};
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal menyinkronkan kategori standar.' });
		}
	}
};
