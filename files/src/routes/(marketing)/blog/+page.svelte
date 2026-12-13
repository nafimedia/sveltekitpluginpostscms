<script lang="ts">
	import { Search, Calendar, Clock, MessageSquare, FileText, SquarePen } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { i18n } from '$lib/stores/i18n.svelte';
	import BlogSidebar from '$lib/components/blog/BlogSidebar.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let searchQuery = $state('');

	$effect.pre(() => {
		searchQuery = data.filters.search || '';
	});

	function handleSearch(e: SubmitEvent) {
		e.preventDefault();
		const params = new URLSearchParams(window.location.search);
		if (searchQuery) {
			params.set('q', searchQuery);
		} else {
			params.delete('q');
		}
		params.set('page', '1');
		goto(`?${params.toString()}`);
	}

	function setCategory(catSlug: string) {
		const params = new URLSearchParams(window.location.search);
		if (catSlug) {
			params.set('category', catSlug);
		} else {
			params.delete('category');
		}
		params.set('page', '1');
		goto(`?${params.toString()}`);
	}

	function formatDate(val: string | Date | null) {
		if (!val) return '';
		const d = new Date(val);
		return d.toLocaleDateString('id-ID', {
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		});
	}

	function estimateReadTime(content: string): number {
		if (!content) return 1;
		const words = content.replace(/<[^>]*>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
		return Math.max(1, Math.ceil(words / 200));
	}

	const themeSettings = $derived((page.data as any)?.themeSettings);
	const sidebarPos = $derived(themeSettings?.layoutSettings?.sidebarPosition || 'right');
	const widgetSettings = $derived(themeSettings?.widgetSettings);

	const orgName = $derived(
		(data as any)?.tenant?.name ||
			(data as any)?.appearance?.appName ||
			'Portal Resmi'
	);
	const postsSection = $derived(
		(themeSettings?.layoutSettings?.sections || []).find((s: any) => s.type === 'posts')
	);
	const blogHeading = $derived(
		postsSection?.content?.title || 'Berita, Artikel & Informasi Terbaru'
	);
	const blogSubtitle = $derived(
		postsSection?.content?.subtitle ||
			`Kumpulan berita kegiatan, publikasi resmi, dan wawasan terbaru dari ${orgName}.`
	);
	const canManagePosts = $derived(
		!!(data as any)?.user && ['admin', 'manager', 'editor'].includes((data as any).user.role)
	);
</script>

<svelte:head>
	<title>{blogHeading} | {orgName}</title>
	<meta name="description" content={blogSubtitle} />
</svelte:head>

<div class="py-12 sm:py-16">
	<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
		<!-- Blog Header -->
		<div class="text-center max-w-2xl mx-auto space-y-4">
			<div class="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-200 dark:border-indigo-900/50 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
				<FileText class="w-3.5 h-3.5" />
				<span>Publikasi Resmi • {orgName}</span>
			</div>
			<h1 class="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
				{blogHeading}
			</h1>
			<p class="text-base text-slate-600 dark:text-slate-400 leading-relaxed">
				{blogSubtitle}
			</p>
			{#if canManagePosts}
				<div class="pt-1 flex items-center justify-center gap-2">
					<a
						href="/posts/create"
						class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs inline-flex items-center gap-1.5 transition-colors"
					>
						<SquarePen class="w-3.5 h-3.5" />
						<span>Tulis Artikel Baru</span>
					</a>
					<a
						href="/posts"
						class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
					>
						Kelola Semua Artikel
					</a>
				</div>
			{/if}
		</div>

		<!-- Filter & Search Bar -->
		<div class="flex flex-col md:flex-row items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
			<!-- Categories Pill Scroll -->
			<div class="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
				<button
					type="button"
					onclick={() => setCategory('')}
					class="px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer {!data.filters.category
						? 'bg-indigo-600 text-white shadow-xs'
						: 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
				>
					Semua Topik
				</button>
				{#each data.categories as cat}
					<button
						type="button"
						onclick={() => setCategory(cat.slug)}
						class="px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer {data.filters.category === cat.slug
							? 'bg-indigo-600 text-white shadow-xs'
							: 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
					>
						{cat.name}
					</button>
				{/each}
			</div>

			<!-- Search -->
			<form onsubmit={handleSearch} class="relative w-full md:w-72">
				<Search class="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
				<input
					type="text"
					bind:value={searchQuery}
					placeholder={i18n.locale === 'id' ? 'Cari artikel...' : 'Search articles...'}
					class="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
				/>
			</form>
		</div>

		<!-- Posts Grid -->
		{#if data.posts.length === 0}
			<div class="py-16 text-center space-y-3">
				<FileText class="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
				<h3 class="text-base font-bold text-slate-900 dark:text-white">Belum ada artikel yang tersedia</h3>
				<p class="text-sm text-slate-500 max-w-sm mx-auto">
					Saat ini belum ada artikel yang dipublikasikan dalam kategori atau kata kunci pencarian ini.
				</p>
			</div>
		{:else}
			{#if sidebarPos === 'none'}
				<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
					{#each data.posts as post (post.id)}
						<article class="group flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all overflow-hidden">
							<!-- Thumbnail Image -->
							<a href="/blog/{post.slug}" class="block relative aspect-video bg-slate-100 dark:bg-slate-800 overflow-hidden">
								{#if post.featuredImage}
									<img
										src={post.featuredImage}
										alt={post.title}
										class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
										loading="lazy"
									/>
								{:else}
									<div class="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500/10 to-purple-500/10 text-indigo-500">
										<FileText class="w-10 h-10 opacity-40" />
									</div>
								{/if}

								{#if post.category}
									<span
										class="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-xs font-semibold text-white bg-indigo-600/90 shadow-xs backdrop-blur-xs"
									>
										{post.category.name}
									</span>
								{/if}
							</a>

							<!-- Body -->
							<div class="p-6 flex-1 flex flex-col justify-between space-y-4">
								<div class="space-y-2">
									<div class="flex items-center gap-3 text-xs text-slate-400">
										<span class="flex items-center gap-1">
											<Calendar class="w-3.5 h-3.5" />
											{formatDate(post.publishedAt || post.createdAt)}
										</span>
										<span>•</span>
										<span class="flex items-center gap-1">
											<Clock class="w-3.5 h-3.5" />
											~{estimateReadTime(post.content || '')} mnt
										</span>
									</div>

									<h2 class="text-lg font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2">
										<a href="/blog/{post.slug}">
											{post.title}
										</a>
									</h2>

									{#if post.excerpt}
										<p class="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
											{post.excerpt}
										</p>
									{/if}
								</div>

								<!-- Author & Comments Footer -->
								<div class="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
									<div class="flex items-center gap-2">
										<div class="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-[10px]">
											{(post.author?.name || 'A').slice(0, 1)}
										</div>
										<span class="font-medium text-slate-700 dark:text-slate-300">
											{post.author?.name || 'Redaksi'}
										</span>
									</div>

									<div class="flex items-center gap-1 text-slate-400">
										<MessageSquare class="w-3.5 h-3.5" />
										<span>{post.commentsCount}</span>
									</div>
								</div>
							</div>
						</article>
					{/each}
				</div>
			{:else}
				<div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
					<div class="{sidebarPos === 'left' ? 'lg:col-span-8 order-1 lg:order-2' : 'lg:col-span-8'} space-y-8">
						<div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
							{#each data.posts as post (post.id)}
								<article class="group flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all overflow-hidden">
									<!-- Thumbnail Image -->
									<a href="/blog/{post.slug}" class="block relative aspect-video bg-slate-100 dark:bg-slate-800 overflow-hidden">
										{#if post.featuredImage}
											<img
												src={post.featuredImage}
												alt={post.title}
												class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
												loading="lazy"
											/>
										{:else}
											<div class="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500/10 to-purple-500/10 text-indigo-500">
												<FileText class="w-10 h-10 opacity-40" />
											</div>
										{/if}

										{#if post.category}
											<span
												class="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-xs font-semibold text-white bg-indigo-600/90 shadow-xs backdrop-blur-xs"
											>
												{post.category.name}
											</span>
										{/if}
									</a>

									<!-- Body -->
									<div class="p-5 flex-1 flex flex-col justify-between space-y-4">
										<div class="space-y-2">
											<div class="flex items-center gap-3 text-xs text-slate-400">
												<span class="flex items-center gap-1">
													<Calendar class="w-3.5 h-3.5" />
													{formatDate(post.publishedAt || post.createdAt)}
												</span>
												<span>•</span>
												<span class="flex items-center gap-1">
													<Clock class="w-3.5 h-3.5" />
													~{estimateReadTime(post.content || '')} mnt
												</span>
											</div>

											<h2 class="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2">
												<a href="/blog/{post.slug}">
													{post.title}
												</a>
											</h2>

											{#if post.excerpt}
												<p class="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
													{post.excerpt}
												</p>
											{/if}
										</div>

										<!-- Author & Comments Footer -->
										<div class="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
											<div class="flex items-center gap-2">
												<div class="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-[10px]">
													{(post.author?.name || 'A').slice(0, 1)}
												</div>
												<span class="font-medium text-slate-700 dark:text-slate-300">
													{post.author?.name || 'Redaksi'}
												</span>
											</div>

											<div class="flex items-center gap-1 text-slate-400">
												<MessageSquare class="w-3.5 h-3.5" />
												<span>{post.commentsCount}</span>
											</div>
										</div>
									</div>
								</article>
							{/each}
						</div>
					</div>

					<div class="{sidebarPos === 'left' ? 'lg:col-span-4 order-2 lg:order-1' : 'lg:col-span-4'}">
						<BlogSidebar
							widgetSettings={widgetSettings}
							categories={data.categories}
							popularPosts={data.posts.slice(0, 5)}
						/>
					</div>
				</div>
			{/if}

			<!-- Pagination Controls -->
			{#if data.pagination.totalPages > 1}
				<div class="flex items-center justify-center gap-2 pt-8">
					{#if data.pagination.page > 1}
						<a
							href="?page={data.pagination.page - 1}{data.filters.category ? `&category=${data.filters.category}` : ''}{data.filters.search ? `&q=${data.filters.search}` : ''}"
							class="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
						>
							Sebelumnya
						</a>
					{/if}
					<span class="px-3 text-xs font-semibold text-slate-500">
						Halaman {data.pagination.page} dari {data.pagination.totalPages}
					</span>
					{#if data.pagination.page < data.pagination.totalPages}
						<a
							href="?page={data.pagination.page + 1}{data.filters.category ? `&category=${data.filters.category}` : ''}{data.filters.search ? `&q=${data.filters.search}` : ''}"
							class="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
						>
							Berikutnya
						</a>
					{/if}
				</div>
			{/if}
		{/if}
	</div>
</div>
