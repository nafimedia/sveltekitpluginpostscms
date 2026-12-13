<script lang="ts">
	import { FolderTree, Plus, Trash, ArrowLeft, Tag, CircleCheck, TriangleAlert, FolderSync } from '@lucide/svelte';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import TablePagination from '$lib/components/ui/TablePagination.svelte';
	import { paginateItems } from '$lib/utils/pagination';
	import { ARCHETYPE_METADATA, type WebsiteArchetype } from '$lib/config/prodiNavPresets';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let currentPage = $state(1);
	let pageSize = $state(10);
	let pagedCategories = $derived(paginateItems(data.categories, currentPage, pageSize));

	let name = $state('');
	let slug = $state('');
	let description = $state('');

	let submitting = $state(false);
	let isSyncingCats = $state(false);
	let selectedArchetype = $state<WebsiteArchetype>('prodi');
	const archetypeList = Object.values(ARCHETYPE_METADATA);

	async function handleSyncDefaultCategories() {
		isSyncingCats = true;
		try {
			const fd = new FormData();
			fd.append('archetype', selectedArchetype);
			const res = await fetch('?/syncDefaults', { method: 'POST', body: fd });
			if (res.ok) {
				toast.success(`Kategori standar ${ARCHETYPE_METADATA[selectedArchetype].shortLabel} berhasil disinkronkan!`);
				await invalidateAll();
			} else {
				toast.error('Gagal menyinkronkan kategori standar');
			}
		} catch {
			toast.error('Terjadi gangguan jaringan');
		} finally {
			isSyncingCats = false;
		}
	}
	let successNotice = $state<string | null>(null);
	let errorMessage = $state<string | null>(null);

	let deleteModalOpen = $state(false);
	let catToDelete = $state<{ id: string; name: string } | null>(null);

	function openDeleteModal(cat: { id: string; name: string }) {
		catToDelete = cat;
		deleteModalOpen = true;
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
	<title>{i18n.t.posts?.categoriesPageTitle || 'Kategori Artikel - Enterprise CMS'}</title>
</svelte:head>

<div class="space-y-6">
	<!-- Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
					<FolderTree class="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
					<span>{i18n.t.posts?.categoriesTitle || 'Kategori Artikel'}</span>
				</h1>
			</div>
		</div>

		<div class="flex items-center gap-2">
			<select
				bind:value={selectedArchetype}
				class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
			>
				{#each archetypeList as arch (arch.id)}
					<option value={arch.id}>Preset: {arch.shortLabel}</option>
				{/each}
			</select>
			<button
				type="button"
				disabled={isSyncingCats}
				onclick={handleSyncDefaultCategories}
				class="px-3 py-1.5 rounded-lg text-xs font-medium border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
			>
				<FolderSync class="w-3.5 h-3.5 {isSyncingCats ? 'animate-spin' : ''}" />
				<span>{isSyncingCats ? 'Menyinkronkan...' : 'Generate Kategori Standar'}</span>
			</button>
		</div>
	</div>

	{#if successNotice}
		<div class="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm flex items-center gap-3">
			<CircleCheck class="w-5 h-5 shrink-0" />
			<p>{successNotice}</p>
		</div>
	{/if}

	{#if errorMessage}
		<div class="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm flex items-center gap-3">
			<TriangleAlert class="w-5 h-5 shrink-0" />
			<p>{errorMessage}</p>
		</div>
	{/if}

	<!-- 2-Column Grid -->
	<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
		<!-- Left: Add Category Form -->
		<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
			<h3 class="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
				<Plus class="w-4 h-4 text-indigo-500" />
				<span>{i18n.t.posts?.addCategoryTitle || 'Tambah Kategori Baru'}</span>
			</h3>

			<form
				method="POST"
				action="?/create"
				use:enhance={() => {
					submitting = true;
					errorMessage = null;
					successNotice = null;
					return async ({ result, update }) => {
						submitting = false;
						if (result.type === 'failure') {
							errorMessage = (result.data?.error as string) || (i18n.t.posts?.toastCategoryError || 'Gagal membuat kategori.');
						} else if (result.type === 'success') {
							successNotice = i18n.t.posts?.toastCategoryCreated || 'Kategori baru berhasil ditambahkan!';
							name = '';
							slug = '';
							description = '';
							setTimeout(() => (successNotice = null), 3000);
						}
						await update();
					};
				}}
				class="space-y-4 text-xs"
			>
				<div>
					<label for="cat-name" class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
						{i18n.t.posts?.categoryNameLabel || 'Nama Kategori *'}
					</label>
					<input
						id="cat-name"
						type="text"
						name="name"
						bind:value={name}
						required
						placeholder={i18n.t.posts?.categoryNamePlaceholder || (i18n.locale === 'id' ? 'mis. Bisnis & Startup' : 'e.g. Business & Startup')}
						class="w-full px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
				</div>

				<div>
					<label for="cat-slug" class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
						{i18n.t.posts?.categorySlugLabel || 'Slug URL (Opsional)'}
					</label>
					<input
						id="cat-slug"
						type="text"
						name="slug"
						bind:value={slug}
						placeholder={i18n.t.posts?.categorySlugPlaceholder || (i18n.locale === 'id' ? 'bisnis-startup (otomatis)' : 'business-startup (auto)')}
						class="w-full px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
					/>
				</div>

				<div>
					<label for="cat-desc" class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
						{i18n.t.posts?.categoryDescLabel || 'Deskripsi Singkat (Opsional)'}
					</label>
					<textarea
						id="cat-desc"
						name="description"
						bind:value={description}
						rows="3"
						placeholder={i18n.t.posts?.categoryDescPlaceholder || (i18n.locale === 'id' ? 'Penjelasan ringkas mengenai topik kategori ini...' : 'Brief explanation about this category topic...')}
						class="w-full p-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
					></textarea>
				</div>

				<button
					type="submit"
					disabled={submitting || !name.trim()}
					class="w-full py-2.5 rounded-xl font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer disabled:opacity-50"
				>
					{submitting ? (i18n.t.posts?.savingCategory || 'Menyimpan...') : (i18n.t.posts?.saveCategoryBtn || 'Simpan Kategori')}
				</button>
			</form>
		</div>

		<!-- Right: Categories List Table -->
		<div class="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
			<div class="overflow-x-auto">
				<table class="w-full text-left text-xs text-slate-600 dark:text-slate-300">
					<thead class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 uppercase font-semibold text-slate-500 dark:text-slate-400">
						<tr>
							<th class="px-4 py-3">{i18n.t.posts?.thCategoryName || 'Nama'}</th>
							<th class="px-4 py-3">{i18n.t.posts?.thCategorySlug || 'Slug'}</th>
							<th class="px-4 py-3">{i18n.t.posts?.categoryDescLabel || 'Deskripsi'}</th>
							<th class="px-4 py-3">{i18n.t.posts?.thCategoryPosts || 'Jumlah Post'}</th>
							<th class="px-4 py-3 text-right">{i18n.t.posts?.thActions || 'Aksi'}</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-200 dark:divide-slate-800">
						{#each pagedCategories as cat (cat.id)}
							<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
								<td class="px-4 py-3.5 whitespace-nowrap">
									<div class="flex items-center gap-2">
										<FolderTree class="w-3.5 h-3.5 text-indigo-500" />
										<span class="font-bold text-slate-900 dark:text-white">{cat.name}</span>
									</div>
								</td>
								<td class="px-4 py-3.5 font-mono text-slate-500 whitespace-nowrap">
									/{cat.slug}
								</td>
								<td class="px-4 py-3.5 max-w-xs truncate text-slate-500">
									{cat.description || '-'}
								</td>
								<td class="px-4 py-3.5 whitespace-nowrap">
									<span class="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-300">
										{cat.postsCount}
									</span>
								</td>
								<td class="px-4 py-3.5 text-right whitespace-nowrap">
									<button
										type="button"
										onclick={() => openDeleteModal(cat)}
										class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
										title={i18n.t.posts?.deleteCategoryTitle || 'Hapus Kategori'}
									>
										<Trash class="w-4 h-4" />
									</button>
								</td>
							</tr>
						{/each}
						{#if data.categories.length === 0}
							<tr>
								<td colspan="5" class="px-4 py-8 text-center text-slate-400">
									{i18n.t.posts?.noCategoriesCreated || 'Belum ada kategori yang dibuat.'}
								</td>
							</tr>
						{/if}
					</tbody>
				</table>
			</div>
			<TablePagination totalItems={data.categories.length} bind:currentPage bind:pageSize />
		</div>
	</div>
</div>

<!-- Confirm Delete Modal -->
{#if catToDelete}
	<ConfirmModal
		open={deleteModalOpen}
		title={i18n.t.posts?.deleteCategoryTitle || 'Hapus Kategori'}
		message={(i18n.t.posts?.deleteCategoryMessage || "Apakah Anda yakin ingin menghapus kategori '{name}'? Artikel di dalam kategori ini tidak akan terhapus namun status kategorinya akan dikosongkan.").replace('{name}', catToDelete.name)}
		confirmText={i18n.t.posts?.confirmDeleteCategory || 'Ya, Hapus'}
		cancelText={i18n.t.posts?.cancel || 'Batal'}
		isDestructive={true}
		onConfirm={async () => {
			if (!catToDelete) return;
			try {
				const formData = new FormData();
				formData.append('id', catToDelete.id);
				const res = await fetch('?/delete', {
					method: 'POST',
					body: formData
				});
				if (res.ok) {
					toast.success(i18n.t.posts?.toastCategoryDeleted || 'Kategori berhasil dihapus.');
					deleteModalOpen = false;
					catToDelete = null;
					await invalidateAll();
				} else {
					toast.error(i18n.t.posts?.toastCategoryError || 'Gagal menghapus kategori.');
				}
			} catch (err) {
				toast.error(i18n.t.posts?.toastNetworkError || 'Terjadi kesalahan jaringan.');
			}
		}}
		onCancel={() => {
			deleteModalOpen = false;
			catToDelete = null;
		}}
	/>
{/if}
