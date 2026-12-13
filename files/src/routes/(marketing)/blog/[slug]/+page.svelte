<script lang="ts">
	import { ArrowLeft, Clock, Eye, Tag as TagIcon, Share2, Check, SquarePen } from '@lucide/svelte';
	import CommentSection from '$lib/components/blog/CommentSection.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let copiedLink = $state(false);

	const orgName = $derived(
		(data as any)?.tenant?.name ||
			(data as any)?.appearance?.appName ||
			'Portal Resmi'
	);

	const canEditPost = $derived(
		!!(data as any)?.user && ['admin', 'manager', 'editor'].includes((data as any).user.role)
	);

	function copyUrl() {
		if (typeof window !== 'undefined') {
			navigator.clipboard.writeText(window.location.href);
			copiedLink = true;
			setTimeout(() => (copiedLink = false), 2500);
		}
	}

	function formatDate(val: string | Date | null) {
		if (!val) return '';
		const d = new Date(val);
		return d.toLocaleDateString('id-ID', {
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		});
	}
</script>

<svelte:head>
	<title>{data.post.metaTitle || data.post.title} | {orgName}</title>
	<meta
		name="description"
		content={data.post.metaDescription || data.post.excerpt || data.post.title}
	/>
	<meta property="og:title" content={data.post.metaTitle || data.post.title} />
	<meta
		property="og:description"
		content={data.post.metaDescription || data.post.excerpt || data.post.title}
	/>
	{#if data.post.featuredImage}
		<meta property="og:image" content={data.post.featuredImage} />
	{/if}
	<meta property="og:type" content="article" />
</svelte:head>

<article class="py-12 sm:py-16">
	<div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
		<!-- Back Button & Admin Edit -->
		<div class="flex items-center justify-between gap-3 flex-wrap">
			<a
				href="/blog"
				class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
			>
				<ArrowLeft class="w-4 h-4" />
				<span>Kembali ke Semua Artikel</span>
			</a>

			{#if canEditPost && data.post?.id}
				<a
					href="/posts/{data.post.id}/edit"
					class="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs inline-flex items-center gap-1.5 transition-colors"
				>
					<SquarePen class="w-3.5 h-3.5" />
					<span>Edit Artikel</span>
				</a>
			{/if}
		</div>

		<!-- Article Header -->
		<header class="space-y-4">
			{#if data.post.category}
				<div class="flex items-center gap-2">
					<a
						href="/blog?category={data.post.category.slug}"
						class="px-3 py-1 rounded-full text-xs font-semibold text-white bg-indigo-600 shadow-xs"
					>
						{data.post.category.name}
					</a>
				</div>
			{/if}

			<h1 class="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
				{data.post.title}
			</h1>

			<!-- Metadata Row -->
			<div class="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-slate-200 dark:border-slate-800 text-xs text-slate-500">
				<!-- Author info -->
				<div class="flex items-center gap-3">
					<div class="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
						{(data.post.author?.name || 'A').slice(0, 1)}
					</div>
					<div>
						<div class="font-bold text-slate-900 dark:text-white">
							{data.post.author?.name || 'Tim Redaksi'}
						</div>
						<div class="text-[11px] text-slate-400">
							{formatDate(data.post.publishedAt || data.post.createdAt)}
						</div>
					</div>
				</div>

				<!-- Read time, views, share -->
				<div class="flex items-center gap-4">
					<span class="flex items-center gap-1" title="Estimasi baca">
						<Clock class="w-3.5 h-3.5" />
						~{data.post.readingTime || 1} menit baca
					</span>
					<span class="flex items-center gap-1" title="Dilihat">
						<Eye class="w-3.5 h-3.5" />
						{data.post.viewsCount} pembaca
					</span>
					<button
						type="button"
						onclick={copyUrl}
						class="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors flex items-center gap-1 cursor-pointer"
						title="Bagikan tautan artikel"
					>
						{#if copiedLink}
							<Check class="w-3.5 h-3.5 text-emerald-500" />
							<span class="text-[11px] text-emerald-500 font-semibold">Tersalin!</span>
						{:else}
							<Share2 class="w-3.5 h-3.5" />
							<span class="text-[11px] hidden sm:inline">Bagikan</span>
						{/if}
					</button>
				</div>
			</div>
		</header>

		<!-- Featured Image -->
		{#if data.post.featuredImage}
			<figure class="rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md">
				<img
					src={data.post.featuredImage}
					alt={data.post.title}
					class="w-full max-h-120 object-cover"
				/>
			</figure>
		{/if}

		<!-- Excerpt Highlight (if present) -->
		{#if data.post.excerpt}
			<div class="p-6 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border-l-4 border-indigo-600 text-base sm:text-lg text-slate-700 dark:text-slate-300 font-medium leading-relaxed italic">
				{data.post.excerpt}
			</div>
		{/if}

		<!-- Article Content Body -->
		<div class="prose prose-slate dark:prose-invert max-w-none text-base sm:text-lg leading-relaxed space-y-4">
			{@html data.post.content}
		</div>

		<!-- Tags Cloud -->
		{#if data.post.tags && data.post.tags.length > 0}
			<div class="pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 flex-wrap">
				<span class="text-xs font-semibold text-slate-400 flex items-center gap-1">
					<TagIcon class="w-3.5 h-3.5" />
					Topik:
				</span>
				{#each data.post.tags as pt}
					<a
						href="/blog?tag={pt.slug}"
						class="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 hover:text-indigo-600 transition-colors"
					>
						#{pt.name}
					</a>
				{/each}
			</div>
		{/if}

		<!-- Comments Section Component -->
		<CommentSection
			postId={data.post.id}
			comments={data.comments}
			allowComments={data.post.allowComments ?? true}
			currentUser={data.currentUser}
		/>
	</div>
</article>

<style>
	:global(.prose img) {
		border-radius: 1rem;
		box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
		margin: 2rem auto;
	}
	:global(.prose a) {
		color: #4f46e5;
		text-decoration: underline;
		font-weight: 500;
	}
	:global(.prose blockquote) {
		border-left: 4px solid #6366f1;
		padding-left: 1.25rem;
		font-style: italic;
	}
	:global(.prose pre) {
		background-color: #0f172a;
		color: #f8fafc;
		border-radius: 0.75rem;
		padding: 1rem;
		overflow-x: auto;
	}
</style>
