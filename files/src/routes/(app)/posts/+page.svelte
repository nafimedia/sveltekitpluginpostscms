<script lang="ts">
	import {
		FileText,
		Plus,
		FolderTree,
		MessageSquare,
		Eye,
		Calendar,
		Clock,
		Search,
		PenLine,
		Trash,
		ExternalLink,
		CircleCheck
	} from '@lucide/svelte';
	import { enhance } from '$app/forms';
	import { goto, invalidateAll } from '$app/navigation';
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let deleteModalOpen = $state(false);
	let postToDelete = $state<{ id: string; title: string } | null>(null);
	let searchInput = $state('');

	$effect.pre(() => {
		searchInput = data.filters.search || '';
	});

	const statusTabs = $derived([
		{ id: 'all', label: i18n.t.posts?.filterAll || 'Semua' },
		{ id: 'published', label: i18n.t.posts?.filterPublished || 'Terbit' },
		{ id: 'draft', label: i18n.t.posts?.filterDraft || 'Draf' },
		{ id: 'scheduled', label: i18n.t.posts?.filterScheduled || 'Terjadwal' },
		{ id: 'archived', label: i18n.t.posts?.filterArchived || 'Arsip' }
	]);

	function openDeleteModal(post: { id: string; title: string }) {
		postToDelete = post;
		deleteModalOpen = true;
	}

	function handleSearch(e: SubmitEvent) {
		e.preventDefault();
		const params = new URLSearchParams(window.location.search);
		if (searchInput) {
			params.set('q', searchInput);
		} else {
			params.delete('q');
		}
		params.set('page', '1');
		goto(`?${params.toString()}`);
	}

	function setStatusFilter(status: string) {
		const params = new URLSearchParams(window.location.search);
		if (status === 'all') {
			params.delete('status');
		} else {
			params.set('status', status);
		}
		params.set('page', '1');
		goto(`?${params.toString()}`);
	}

	function setCategoryFilter(categoryId: string) {
		const params = new URLSearchParams(window.location.search);
		if (!categoryId) {
			params.delete('category');
		} else {
			params.set('category', categoryId);
		}
		params.set('page', '1');
		goto(`?${params.toString()}`);
	}

	function formatDate(val: string | Date | null) {
		if (!val) return '-';
		const d = new Date(val);
		return d.toLocaleDateString(i18n.locale === 'en' ? 'en-US' : 'id-ID', {
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		});
	}
</script>

<svelte:head>
	<title>{i18n.t.posts?.pageTitle || 'Manajemen Artikel & Post - Enterprise Dashboard'}</title>
</svelte:head>

<div class="space-y-5">
	<!-- Page Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
		<div>
			<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
				<FileText class="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
				<span>{i18n.t.posts?.title || 'Artikel & Post'}</span>
			</h1>
		</div>

		<div class="flex items-center gap-2 flex-wrap sm:flex-nowrap w-full sm:w-auto">
			<div class="flex items-center gap-2 flex-1 sm:flex-initial w-full sm:w-auto">
				<a
					href="/posts/categories"
					class="flex-1 sm:flex-initial justify-center px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 shadow-2xs"
				>
					<FolderTree class="w-3.5 h-3.5 text-indigo-500" />
					<span>{i18n.t.posts?.categoriesBtn || 'Kategori'}</span>
				</a>
				<a
					href="/posts/comments"
					class="flex-1 sm:flex-initial justify-center px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 shadow-2xs relative"
				>
					<MessageSquare class="w-3.5 h-3.5 text-amber-500" />
					<span>{i18n.t.posts?.commentsBtn || 'Komentar'}</span>
					{#if data.stats.pendingComments > 0}
						<span class="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-white">
							{data.stats.pendingComments}
						</span>
					{/if}
				</a>
			</div>
			<a
				href="/posts/create"
				class="w-full sm:w-auto justify-center px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer shrink-0"
			>
				<Plus class="w-3.5 h-3.5" />
				<span>{i18n.t.posts?.writeNewBtn || 'Tulis Artikel Baru'}</span>
			</a>
		</div>
	</div>

	<!-- Top Metric Cards -->
	<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
		<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-1">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.t.posts?.statsTotal || 'Total Post'}</span>
			<p class="text-xl font-bold text-slate-900 dark:text-white mt-1">{data.stats.total}</p>
		</div>
		<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-1">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">{i18n.t.posts?.statsPublished || 'Diterbitkan'}</span>
			<p class="text-xl font-bold text-slate-900 dark:text-white mt-1">{data.stats.published}</p>
		</div>
		<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-1">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.t.posts?.statsDrafts || 'Draf'}</span>
			<p class="text-xl font-bold text-slate-900 dark:text-white mt-1">{data.stats.drafts}</p>
		</div>
		<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-1">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-amber-500">{i18n.t.posts?.statsScheduled || 'Terjadwal'}</span>
			<p class="text-xl font-bold text-slate-900 dark:text-white mt-1">{data.stats.scheduled}</p>
		</div>
		<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-1">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-indigo-500">{i18n.t.posts?.statsViews || 'Total Pembaca'}</span>
			<p class="text-xl font-bold text-slate-900 dark:text-white mt-1">{data.stats.totalViews.toLocaleString()}</p>
		</div>
		<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-1">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-rose-500">{i18n.t.posts?.statsModeration || 'Moderasi'}</span>
			<p class="text-xl font-bold text-slate-900 dark:text-white mt-1">{data.stats.pendingComments}</p>
		</div>
	</div>

	<!-- Controls & Filters Bar -->
	<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
		<!-- Status Filter Tabs -->
		<div class="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
			{#each statusTabs as tab}
				<button
					type="button"
					onclick={() => setStatusFilter(tab.id)}
					class="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer {data.filters.status === tab.id
						? 'bg-indigo-600 text-white shadow-xs'
						: 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
				>
					{tab.label}
				</button>
			{/each}
		</div>

		<!-- Search & Category Filter -->
		<div class="flex items-center gap-2 flex-col sm:flex-row w-full md:w-auto">
			<!-- Category Select -->
			<select
				value={data.filters.category}
				onchange={(e) => setCategoryFilter(e.currentTarget.value)}
				class="w-full sm:w-auto px-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
			>
				<option value="">{i18n.t.posts?.allCategories || 'Semua Kategori'}</option>
				{#each data.categories as cat}
					<option value={cat.id}>{cat.name}</option>
				{/each}
			</select>

			<!-- Search Form -->
			<form onsubmit={handleSearch} class="relative w-full sm:w-60">
				<Search class="w-3.5 h-3.5 absolute left-3 top-2 text-slate-400" />
				<input
					type="text"
					bind:value={searchInput}
					placeholder={i18n.t.posts?.searchPlaceholder || 'Cari judul post...'}
					class="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
				/>
			</form>
		</div>
	</div>

	<!-- Posts Table -->
	<div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden min-w-0">
		{#if data.posts.length === 0}
			<div class="p-8 sm:p-10 text-center space-y-3">
				<div class="mx-auto w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
					<FileText class="w-5 h-5" />
				</div>
				<h3 class="text-sm font-bold text-slate-900 dark:text-white">{i18n.t.posts?.emptyTitle || 'Tidak ada artikel ditemukan'}</h3>
				<p class="text-xs text-slate-500 max-w-sm mx-auto">
					{i18n.t.posts?.emptyDesc || 'Belum ada artikel yang cocok dengan filter yang dipilih atau Anda belum menerbitkan tulisan.'}
				</p>
				<div>
					<a
						href="/posts/create"
						class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
					>
						<Plus class="w-3.5 h-3.5" />
						<span>{i18n.t.posts?.startWritingBtn || 'Mulai Tulis Artikel'}</span>
					</a>
				</div>
			</div>
		{:else}
			<div class="overflow-x-auto min-w-0">
				<table class="w-full text-left text-xs text-slate-600 dark:text-slate-300 min-w-162.5">
					<thead class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase font-semibold text-slate-500 dark:text-slate-400">
						<tr>
							<th class="py-2.5 px-3">{i18n.t.posts?.thArticle || 'Artikel'}</th>
							<th class="py-2.5 px-3">{i18n.t.posts?.thCategory || 'Kategori'}</th>
							<th class="py-2.5 px-3">{i18n.t.posts?.thAuthor || 'Penulis'}</th>
							<th class="py-2.5 px-3">{i18n.t.posts?.thStatus || 'Status'}</th>
							<th class="py-2.5 px-3">{i18n.t.posts?.thStats || 'Statistik'}</th>
							<th class="py-2.5 px-3">{i18n.t.posts?.thDate || 'Tanggal'}</th>
							<th class="py-2.5 px-3 text-right">{i18n.t.posts?.thActions || 'Aksi'}</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-200 dark:divide-slate-800">
						{#each data.posts as post (post.id)}
							<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
								<!-- Title & Excerpt -->
								<td class="py-2.5 px-3 max-w-xs sm:max-w-md">
									<div class="space-y-1">
										<a
											href="/posts/{post.id}/edit"
											class="font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors line-clamp-1"
										>
											{post.title}
										</a>
										<p class="text-xs text-slate-400 line-clamp-1">
											/{post.slug}
										</p>
									</div>
								</td>

								<!-- Category -->
								<td class="py-2.5 px-3 whitespace-nowrap">
									{#if post.category}
										<span class="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
											{post.category.name}
										</span>
									{:else}
										<span class="text-xs text-slate-400">{i18n.t.posts?.uncategorized || 'Tanpa Kategori'}</span>
									{/if}
								</td>

								<!-- Author -->
								<td class="py-2.5 px-3 whitespace-nowrap text-xs">
									<div class="font-medium text-slate-900 dark:text-white">
										{post.author?.name || (i18n.t.posts?.systemAuthor || 'Sistem')}
									</div>
								</td>

								<!-- Status Badge -->
								<td class="py-2.5 px-3 whitespace-nowrap">
									{#if post.status === 'published'}
										<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
											{i18n.t.posts?.statusPublished || 'Terbit'}
										</span>
									{:else if post.status === 'scheduled'}
										<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
											{i18n.t.posts?.statusScheduled || 'Terjadwal'}
										</span>
									{:else if post.status === 'archived'}
										<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
											{i18n.t.posts?.statusArchived || 'Arsip'}
										</span>
									{:else}
										<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20">
											{i18n.t.posts?.statusDraft || 'Draf'}
										</span>
									{/if}
								</td>

								<!-- Stats: Views & Comments -->
								<td class="py-2.5 px-3 whitespace-nowrap text-xs text-slate-500">
									<div class="flex items-center gap-3">
										<span class="flex items-center gap-1" title={i18n.t.posts?.tooltipViews || 'Dilihat'}>
											<Eye class="w-3.5 h-3.5 text-slate-400" />
											{post.viewsCount}
										</span>
										<span class="flex items-center gap-1" title={i18n.t.posts?.tooltipComments || 'Komentar'}>
											<MessageSquare class="w-3.5 h-3.5 text-slate-400" />
											{post.commentsCount}
										</span>
									</div>
								</td>

								<!-- Dates -->
								<td class="py-2.5 px-3 whitespace-nowrap text-xs text-slate-500">
									{#if post.status === 'scheduled' && post.publishedAt}
										<span class="text-amber-600 dark:text-amber-400 font-medium">
											{(i18n.t.posts?.willPublish || 'Akan terbit: {date}').replace('{date}', formatDate(post.publishedAt))}
										</span>
									{:else if post.publishedAt}
										<span>{formatDate(post.publishedAt)}</span>
									{:else}
										<span>{formatDate(post.createdAt)}</span>
									{/if}
								</td>

								<!-- Actions -->
								<td class="py-2.5 px-3 whitespace-nowrap text-right text-xs">
									<div class="flex items-center justify-end gap-1">
										{#if post.status === 'published'}
											<a
												href="/blog/{post.slug}"
												target="_blank"
												title={i18n.t.posts?.tooltipOpenPublic || 'Buka Halaman Publik'}
												class="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
											>
												<ExternalLink class="w-4 h-4" />
											</a>
										{/if}
										<a
											href="/posts/{post.id}/edit"
											title={i18n.t.posts?.tooltipEdit || 'Edit Post'}
											class="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
										>
											<PenLine class="w-4 h-4" />
										</a>
										<button
											type="button"
											onclick={() => openDeleteModal(post)}
											title={i18n.t.posts?.tooltipDelete || 'Hapus Post'}
											class="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
										>
											<Trash class="w-4 h-4" />
										</button>
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

			<!-- Pagination -->
			{#if data.pagination.totalPages > 1}
				<div class="flex items-center justify-between px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
					<span>
						{(i18n.t.posts?.paginationShowing || 'Menampilkan {start} - {end} dari {total} post')
							.replace('{start}', String(((data.pagination.page - 1) * data.pagination.limit) + 1))
							.replace('{end}', String(Math.min(data.pagination.page * data.pagination.limit, data.pagination.total)))
							.replace('{total}', String(data.pagination.total))}
					</span>
					<div class="flex items-center gap-1">
						{#if data.pagination.page > 1}
							<a
								href="?page={data.pagination.page - 1}"
								class="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
							>
								{i18n.t.posts?.paginationPrev || 'Sebelumnya'}
							</a>
						{/if}
						<span class="px-3 py-1 font-semibold text-slate-900 dark:text-white">
							{(i18n.t.posts?.paginationPage || 'Hal {page} / {totalPages}')
								.replace('{page}', String(data.pagination.page))
								.replace('{totalPages}', String(data.pagination.totalPages))}
						</span>
						{#if data.pagination.page < data.pagination.totalPages}
							<a
								href="?page={data.pagination.page + 1}"
								class="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
							>
								{i18n.t.posts?.paginationNext || 'Berikutnya'}
							</a>
						{/if}
					</div>
				</div>
			{/if}
		{/if}
	</div>
</div>

<!-- Confirm Delete Modal -->
{#if postToDelete}
	<ConfirmModal
		open={deleteModalOpen}
		title={i18n.t.posts?.deleteModalTitle || 'Hapus Artikel'}
		message={(i18n.t.posts?.deleteModalMessage || "Apakah Anda yakin ingin menghapus artikel '{title}'? Tindakan ini akan menghapus komentar terkait dan tidak dapat dibatalkan.").replace('{title}', postToDelete.title)}
		confirmText={i18n.t.posts?.confirmDelete || 'Ya, Hapus Artikel'}
		cancelText={i18n.t.posts?.cancel || 'Batal'}
		isDestructive={true}
		onConfirm={async () => {
			if (!postToDelete) return;
			try {
				const formData = new FormData();
				formData.append('id', postToDelete.id);
				const res = await fetch('?/delete', {
					method: 'POST',
					body: formData
				});
				if (res.ok) {
					toast.success(i18n.t.posts?.toastDeleted || 'Artikel berhasil dihapus.');
					deleteModalOpen = false;
					postToDelete = null;
					await invalidateAll();
				} else {
					toast.error(i18n.t.posts?.toastDeleteError || 'Gagal menghapus artikel.');
				}
			} catch (err) {
				toast.error(i18n.t.posts?.toastNetworkError || 'Terjadi kesalahan jaringan.');
			}
		}}
		onCancel={() => {
			deleteModalOpen = false;
			postToDelete = null;
		}}
	/>
{/if}
