import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { postService } from '$lib/server/services/post.service';
import { moduleService } from '$lib/server/services/module.service';
import { tenantService } from '$lib/server/services/tenant.service';

export const load: PageServerLoad = async ({ locals, url }) => {
	const tenantId = tenantService.getEffectiveTenantId(locals);

	if (!(await moduleService.isModuleInstalled('posts')) || !(await moduleService.isModuleActive('posts', tenantId))) {
		throw error(404, 'Halaman blog tidak tersedia.');
	}

	const categorySlug = url.searchParams.get('category') || undefined;
	const tagSlug = url.searchParams.get('tag') || undefined;
	const search = url.searchParams.get('q') || url.searchParams.get('search') || undefined;
	const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));

	const [postsData, categories] = await Promise.all([
		postService.getPublicPosts(tenantId, {
			categorySlug,
			tagSlug,
			search,
			page,
			limit: 9
		}),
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
		categories,
		filters: {
			category: categorySlug || '',
			tag: tagSlug || '',
			search: search || ''
		}
	};
};
