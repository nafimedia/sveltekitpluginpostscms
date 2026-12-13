<script lang="ts">
	import {
		MessageSquare,
		ArrowLeft,
		Check,
		X,
		Trash,
		ShieldAlert,
		RotateCcw,
		ExternalLink,
		CircleCheck,
		TriangleAlert
	} from '@lucide/svelte';
	import { enhance } from '$app/forms';
	import { goto, invalidateAll } from '$app/navigation';
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import TablePagination from '$lib/components/ui/TablePagination.svelte';
	import { paginateItems } from '$lib/utils/pagination';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let currentPage = $state(1);
	let pageSize = $state(15);
	let pagedComments = $derived(paginateItems(data.comments, currentPage, pageSize));

	let deleteModalOpen = $state(false);
	let commentToDelete = $state<string | null>(null);

	const filterTabs = $derived([
		{ id: 'all', label: i18n.t.posts?.tabAll || 'Semua' },
		{ id: 'pending', label: i18n.t.posts?.tabPending || 'Menunggu Persetujuan' },
		{ id: 'approved', label: i18n.t.posts?.tabApproved || 'Disetujui' },
		{ id: 'spam', label: i18n.t.posts?.tabSpam || 'Spam' },
		{ id: 'trash', label: i18n.t.posts?.tabTrash || 'Sampah' }
	]);

	function setFilter(status: string) {
		const params = new URLSearchParams(window.location.search);
		if (status === 'all') {
			params.delete('status');
		} else {
			params.set('status', status);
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
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}
</script>

<svelte:head>
	<title>{i18n.t.posts?.commentsPageTitle || 'Moderasi Komentar - Enterprise CMS'}</title>
</svelte:head>

<div class="space-y-6">
	<!-- Header -->
	<div class="flex items-center justify-between">
		<div class="flex items-center gap-3">
			<a
				href="/posts"
				class="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
				title={i18n.t.posts?.title || 'Kembali ke Artikel'}
			>
				<ArrowLeft class="w-4 h-4" />
			</a>
			<div>
				<h1 class="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
					<MessageSquare class="w-5 h-5 text-amber-500" />
					<span>{i18n.t.posts?.commentsTitle || 'Moderasi Komentar'}</span>
				</h1>
			</div>
		</div>
	</div>

	<!-- Filter Tabs -->
	<div class="flex items-center gap-1 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800">
		{#each filterTabs as tab}
			<button
				type="button"
				onclick={() => setFilter(tab.id)}
				class="px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer {data.currentStatus === tab.id
					? 'bg-indigo-600 text-white shadow-xs'
					: 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
			>
				{tab.label}
			</button>
		{/each}
	</div>

	<!-- Comments Table -->
	<div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
		{#if data.comments.length === 0}
			<div class="p-12 text-center space-y-2">
				<MessageSquare class="w-8 h-8 text-slate-400 mx-auto" />
				<h3 class="text-sm font-bold text-slate-900 dark:text-white">{i18n.t.posts?.noCommentsFound || 'Tidak ada komentar di bagian ini'}</h3>
				<p class="text-xs text-slate-500 dark:text-slate-400">{i18n.t.posts?.noCommentsDesc || 'Komentar baru dari pengunjung atau pembaca akan muncul di antrean ini.'}</p>
			</div>
		{:else}
			<div class="overflow-x-auto">
				<table class="w-full text-left text-xs text-slate-600 dark:text-slate-300">
					<thead class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 uppercase font-semibold text-slate-500 dark:text-slate-400">
						<tr>
							<th class="px-4 py-3">{i18n.t.posts?.thCommentAuthor || 'Pengirim'}</th>
							<th class="px-4 py-3">{i18n.t.posts?.thCommentContent || 'Isi Komentar'}</th>
							<th class="px-4 py-3">{i18n.t.posts?.thArticle || 'Pada Artikel'}</th>
							<th class="px-4 py-3">{i18n.t.posts?.thStatus || 'Status'}</th>
							<th class="px-4 py-3">{i18n.t.posts?.thDate || 'Tanggal'}</th>
							<th class="px-4 py-3 text-right">{i18n.t.posts?.thActions || 'Aksi Moderasi'}</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-200 dark:divide-slate-800">
						{#each pagedComments as c (c.id)}
							<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
								<!-- Author info -->
								<td class="px-4 py-3.5 whitespace-nowrap">
									<div class="font-bold text-slate-900 dark:text-white">{c.authorName}</div>
									<div class="text-[11px] text-slate-400">{c.authorEmail || '-'}</div>
									{#if c.ipAddress}
										<div class="text-[10px] text-slate-400 font-mono mt-0.5">IP: {c.ipAddress}</div>
									{/if}
								</td>

								<!-- Content -->
								<td class="px-4 py-3.5 max-w-sm">
									<p class="text-slate-800 dark:text-slate-200 line-clamp-3 leading-relaxed">
										{c.content}
									</p>
								</td>

								<!-- Post title -->
								<td class="px-4 py-3.5 whitespace-nowrap max-w-xs truncate">
									{#if c.post}
										<a
											href="/posts/{c.post.id}/edit"
											class="font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
										>
											{c.post.title}
										</a>
									{:else}
										<span class="text-slate-400">-</span>
									{/if}
								</td>

								<!-- Status -->
								<td class="px-4 py-3.5 whitespace-nowrap">
									{#if c.status === 'approved'}
										<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
											{i18n.t.posts?.tabApproved || 'Disetujui'}
										</span>
									{:else if c.status === 'pending'}
										<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20">
											{i18n.t.posts?.tabPending || 'Menunggu'}
										</span>
									{:else if c.status === 'spam'}
										<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-600 border border-rose-500/20">
											{i18n.t.posts?.tabSpam || 'Spam'}
										</span>
									{:else}
										<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-500/10 text-slate-600 border border-slate-500/20">
											{i18n.t.posts?.tabTrash || 'Sampah'}
										</span>
									{/if}
								</td>

								<!-- Date -->
								<td class="px-4 py-3.5 whitespace-nowrap text-slate-400">
									{formatDate(c.createdAt)}
								</td>

								<!-- Moderation Actions -->
								<td class="px-4 py-3.5 whitespace-nowrap text-right">
									<div class="flex items-center justify-end gap-1">
										{#if c.status !== 'approved'}
											<form method="POST" action="?/updateStatus" use:enhance>
												<input type="hidden" name="id" value={c.id} />
												<input type="hidden" name="status" value="approved" />
												<button
													type="submit"
													class="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
													title={i18n.t.posts?.approveComment || 'Setujui Komentar'}
												>
													<Check class="w-4 h-4" />
												</button>
											</form>
										{/if}

										{#if c.status === 'approved'}
											<form method="POST" action="?/updateStatus" use:enhance>
												<input type="hidden" name="id" value={c.id} />
												<input type="hidden" name="status" value="pending" />
												<button
													type="submit"
													class="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors cursor-pointer"
													title={i18n.t.posts?.tabPending || 'Tarik ke Status Menunggu'}
												>
													<RotateCcw class="w-4 h-4" />
												</button>
											</form>
										{/if}

										{#if c.status !== 'spam'}
											<form method="POST" action="?/updateStatus" use:enhance>
												<input type="hidden" name="id" value={c.id} />
												<input type="hidden" name="status" value="spam" />
												<button
													type="submit"
													class="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors cursor-pointer"
													title={i18n.t.posts?.markSpam || 'Tandai Spam'}
												>
													<ShieldAlert class="w-4 h-4" />
												</button>
											</form>
										{/if}

										{#if c.status !== 'trash'}
											<form method="POST" action="?/updateStatus" use:enhance>
												<input type="hidden" name="id" value={c.id} />
												<input type="hidden" name="status" value="trash" />
												<button
													type="submit"
													class="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
													title={i18n.t.posts?.moveToTrash || 'Pindahkan ke Sampah'}
												>
													<Trash class="w-4 h-4" />
												</button>
											</form>
										{:else}
											<button
												type="button"
												onclick={() => {
													commentToDelete = c.id;
													deleteModalOpen = true;
												}}
												class="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
												title={i18n.t.posts?.deletePermanently || 'Hapus Permanen'}
											>
												<Trash class="w-4 h-4" />
											</button>
										{/if}
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<TablePagination totalItems={data.comments.length} bind:currentPage bind:pageSize />
		{/if}
	</div>
</div>

<!-- Confirm Permanent Delete Modal -->
<ConfirmModal
	open={deleteModalOpen}
	title={i18n.t.posts?.deletePermanently || 'Hapus Komentar Permanen'}
	message={i18n.locale === 'en' ? 'Are you sure you want to permanently delete this comment from the database? This action cannot be reversed.' : 'Apakah Anda yakin ingin menghapus komentar ini secara permanen dari basis data? Tindakan ini tidak dapat dipulihkan.'}
	confirmText={i18n.t.posts?.deletePermanently || 'Ya, Hapus Permanen'}
	cancelText={i18n.t.posts?.cancel || 'Batal'}
	isDestructive={true}
	onConfirm={async () => {
		if (!commentToDelete) return;
		try {
			const formData = new FormData();
			formData.append('id', commentToDelete);
			const res = await fetch('?/delete', {
				method: 'POST',
				body: formData
			});
			if (res.ok) {
				toast.success(i18n.t.posts?.toastCommentDeleted || 'Komentar berhasil dihapus permanen.');
				deleteModalOpen = false;
				commentToDelete = null;
				await invalidateAll();
			} else {
				toast.error(i18n.locale === 'en' ? 'Failed to delete comment.' : 'Gagal menghapus komentar.');
			}
		} catch (err) {
			toast.error(i18n.t.posts?.toastNetworkError || 'Terjadi kesalahan jaringan.');
		}
	}}
	onCancel={() => {
		deleteModalOpen = false;
		commentToDelete = null;
	}}
/>
