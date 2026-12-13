<script lang="ts">
	import {
		ArrowLeft,
		Save,
		Calendar,
		Clock,
		FolderTree,
		Tag as TagIcon,
		Image as ImageIcon,
		MessageSquare,
		Search,
		Globe,
		Plus,
		X,
		CircleCheck,
		TriangleAlert,
		Trash,
		ExternalLink
	} from '@lucide/svelte';
	import { enhance, deserialize } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import RichTextEditor from '$lib/components/editor/RichTextEditor.svelte';
	import ImageUploader from '$lib/components/ui/ImageUploader.svelte';
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// Format datetime for input type="datetime-local"
	function toDateTimeLocalString(date: Date | string | null): string {
		if (!date) return '';
		const d = new Date(date);
		if (isNaN(d.getTime())) return '';
		const pad = (n: number) => n.toString().padStart(2, '0');
		return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
	}

	// Post State
	let title = $state('');
	let slug = $state('');
	let isCustomSlug = $state(false);
	let content = $state('');
	let excerpt = $state('');
	let status = $state<'draft' | 'published' | 'scheduled' | 'archived'>('draft');
	let manualPublishedAt = $state('');
	let categoryId = $state('');
	let featuredImage = $state('');
	let allowComments = $state(true);
	let metaTitle = $state('');
	let metaDescription = $state('');
	let tags = $state<string[]>([]);
	let tagInput = $state('');

	// Quick category inline form
	let showNewCategory = $state(false);
	let newCatName = $state('');
	let newCatLoading = $state(false);
	let localCategories = $state<any[]>([]);

	$effect.pre(() => {
		title = data.post.title;
		slug = data.post.slug;
		content = data.post.content || '';
		excerpt = data.post.excerpt || '';
		status = data.post.status as any;
		manualPublishedAt = toDateTimeLocalString(data.post.publishedAt);
		categoryId = data.post.categoryId || '';
		featuredImage = data.post.featuredImage || '';
		allowComments = data.post.allowComments ?? true;
		metaTitle = data.post.metaTitle || '';
		metaDescription = data.post.metaDescription || '';
		tags = data.post.tags ? data.post.tags.map((t: any) => t.name || t.tag?.name || '') : [];
		localCategories = [...data.categories];
	});

	// Submitting state
	let submitting = $state(false);
	let successNotice = $state<string | null>(null);
	let errorMessage = $state<string | null>(null);
	let deleteModalOpen = $state(false);

	// Tag handlers
	function addTag(tagName: string) {
		const clean = tagName.trim().toLowerCase();
		if (clean && !tags.includes(clean)) {
			tags = [...tags, clean];
		}
		tagInput = '';
	}

	function removeTag(tagToRemove: string) {
		tags = tags.filter((t) => t !== tagToRemove);
	}

	function handleTagKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ',') {
			e.preventDefault();
			if (tagInput) {
				addTag(tagInput);
			}
		}
	}

	// Schedule check derived
	let isFutureDate = $derived.by(() => {
		if (!manualPublishedAt) return false;
		return new Date(manualPublishedAt).getTime() > Date.now();
	});

	// Quick create category via fetch
	async function createQuickCategory() {
		if (!newCatName.trim()) return;
		newCatLoading = true;
		try {
			const fd = new FormData();
			fd.append('name', newCatName.trim());
			const res = await fetch('?/quickCategory', {
				method: 'POST',
				body: fd
			});
			const result = deserialize(await res.text());
			if (result.type === 'success' && (result.data as any)?.category) {
				localCategories = [...localCategories, (result.data as any).category];
				categoryId = (result.data as any).category.id;
				newCatName = '';
				showNewCategory = false;
			}
		} catch (e) {
			console.error('Failed to create category:', e);
		} finally {
			newCatLoading = false;
		}
	}

	// SEO Preview derived
	let seoPreviewTitle = $derived(metaTitle || title || 'Judul Halaman Artikel');
	let seoPreviewDesc = $derived(
		metaDescription ||
		excerpt ||
		(content ? content.replace(/<[^>]*>/g, '').slice(0, 150) + '...' : 'Deskripsi cuplikan artikel yang menarik akan muncul di hasil pencarian Google.')
	);
</script>

<svelte:head>
	<title>Edit: {title} - Enterprise CMS</title>
</svelte:head>

<div class="space-y-6 pb-16">
	<!-- Form container -->
	<form
		method="POST"
		action="?/update"
		use:enhance={() => {
			submitting = true;
			errorMessage = null;
			successNotice = null;
			return async ({ result, update }) => {
				submitting = false;
				if (result.type === 'failure') {
					errorMessage = (result.data?.error as string) || 'Gagal memperbarui artikel.';
				} else if (result.type === 'success') {
					successNotice = 'Perubahan artikel berhasil disimpan!';
					setTimeout(() => successNotice = null, 4000);
				}
				await update();
			};
		}}
	>
		<!-- Top Action Bar -->
		<div class="sticky top-16 z-10 flex items-center justify-between py-3 mb-6 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
			<div class="flex items-center gap-3">
				<a
					href="/posts"
					class="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
					title="Kembali ke Daftar"
				>
					<ArrowLeft class="w-4 h-4" />
				</a>
				<div>
					<h2 class="text-base font-bold text-slate-900 dark:text-white">Edit Artikel</h2>
					<div class="flex items-center gap-2 text-xs text-slate-400">
						<span>Dibuat oleh: <strong class="text-slate-600 dark:text-slate-300">{data.post.author?.name || 'Sistem'}</strong></span>
						<span>•</span>
						<span>Views: <strong>{data.post.viewsCount}</strong></span>
					</div>
				</div>
			</div>

			<div class="flex items-center gap-2">
				{#if data.post.status === 'published'}
					<a
						href="/blog/{data.post.slug}"
						target="_blank"
						class="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1.5"
						title="Lihat halaman publik artikel"
					>
						<ExternalLink class="w-3.5 h-3.5 text-indigo-500" />
						<span class="hidden sm:inline">Pratinjau Publik</span>
					</a>
				{/if}

				<button
					type="button"
					onclick={() => deleteModalOpen = true}
					class="p-2 rounded-xl border border-rose-200 dark:border-rose-900/50 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
					title="Hapus Artikel"
				>
					<Trash class="w-4 h-4" />
				</button>

				<button
					type="submit"
					disabled={submitting || !title.trim()}
					class="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
				>
					<Save class="w-3.5 h-3.5" />
					<span>{submitting ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
				</button>
			</div>
		</div>

		<!-- Feedback notices -->
		{#if successNotice}
			<div class="p-4 mb-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm flex items-center gap-3">
				<CircleCheck class="w-5 h-5 shrink-0" />
				<p>{successNotice}</p>
			</div>
		{/if}

		{#if errorMessage}
			<div class="p-4 mb-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm flex items-center gap-3">
				<TriangleAlert class="w-5 h-5 shrink-0" />
				<p>{errorMessage}</p>
			</div>
		{/if}

		<!-- Hidden state inputs for form submission -->
		<input type="hidden" name="status" value={status} />
		<input type="hidden" name="tags" value={tags.join(',')} />

		<!-- Main 2-Column Grid -->
		<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
			<!-- Left Column: Title, Slug, Rich Editor, Excerpt (Span 2) -->
			<div class="lg:col-span-2 space-y-6">
				<!-- Title Input -->
				<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
					<input
						id="post-title"
						type="text"
						name="title"
						bind:value={title}
						placeholder={i18n.locale === 'id' ? 'Ketik judul artikel di sini...' : 'Type article title here...'}
						required
						class="w-full text-lg sm:text-xl font-bold bg-transparent border-0 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-0"
					/>

					<!-- Slug / Permalink bar -->
					<div class="flex flex-wrap items-baseline gap-1.5 text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
						<span class="inline-flex items-center gap-1.5 shrink-0 font-medium text-slate-500 dark:text-slate-400">
							<Globe class="w-3.5 h-3.5 text-slate-400 shrink-0 self-center" />
							<span>Permalink:</span>
							<span class="text-slate-400">/blog/</span>
						</span>
						{#if isCustomSlug}
							<div class="inline-flex items-center gap-1.5 flex-1 min-w-48">
								<input
									id="post-slug"
									type="text"
									name="slug"
									bind:value={slug}
									class="flex-1 min-w-0 py-1 px-2.5 rounded-lg border border-indigo-500/40 focus:border-indigo-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-xs focus:outline-none"
								/>
								<button
									type="button"
									onclick={() => isCustomSlug = false}
									class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-500 cursor-pointer"
								>
									OK
								</button>
							</div>
						{:else}
							<span class="font-mono text-slate-700 dark:text-slate-300 break-all select-all font-medium">{slug}</span>
							<input type="hidden" name="slug" value={slug} />
							<button
								type="button"
								onclick={() => isCustomSlug = true}
								class="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 hover:underline cursor-pointer shrink-0 ml-0.5"
							>
								Edit
							</button>
						{/if}
					</div>
				</div>

				<!-- Visual Rich-Text WYSIWYG Editor -->
				<div class="space-y-2">
					<span class="block text-xs font-semibold uppercase text-slate-500">Isi Konten Artikel</span>
					<div id="content-editor">
						<RichTextEditor
							bind:value={content}
							name="content"
							placeholder={i18n.locale === 'id' ? 'Tulis artikel berkualitas di sini...' : 'Write quality article here...'}
							minHeight="480px"
						/>
					</div>
				</div>

				<!-- Excerpt Card -->
				<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-2">
					<label for="excerpt-input" class="block text-xs font-semibold uppercase text-slate-500">Ringkasan / Excerpt</label>
					<p class="text-xs text-slate-400">
						Cuplikan singkat artikel yang ditampilkan di feed kartu blog dan pengantar halaman.
					</p>
					<textarea
						id="excerpt-input"
						name="excerpt"
						bind:value={excerpt}
						rows="3"
						placeholder={i18n.locale === 'id' ? 'Tulis ringkasan 1-2 kalimat...' : 'Write a 1-2 sentence summary...'}
						class="w-full p-3 rounded-xl text-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
					></textarea>
				</div>
			</div>

			<!-- Right Column: Publishing, Category, Tags, Image, Discussion, SEO (Span 1) -->
			<div class="space-y-5">
				<!-- Panel 1: Publikasi & Tanggal Manual -->
				<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
					<div class="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
						<Calendar class="w-4 h-4 text-indigo-500" />
						Publikasi & Jadwal
					</div>

					<!-- Status selector -->
					<div>
						<label for="status-select" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Status Publikasi</label>
						<select
							id="status-select"
							name="status"
							bind:value={status}
							class="w-full px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
						>
							<option value="draft">Draf (Disimpan privat)</option>
							<option value="published">Diterbitkan (Publik)</option>
							<option value="scheduled">Terjadwal</option>
							<option value="archived">Arsip</option>
						</select>
					</div>

					<!-- Manual Date / Schedule Picker -->
					<div>
						<label for="publish-date" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
							Atur Tanggal & Jam Terbit
						</label>
						<input
							id="publish-date"
							type="datetime-local"
							name="publishedAt"
							bind:value={manualPublishedAt}
							class="w-full px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
						/>
						{#if isFutureDate}
							<p class="text-[11px] text-amber-500 mt-1.5 flex items-center gap-1">
								<Clock class="w-3.5 h-3.5 shrink-0" />
								Artikel akan otomatis terjadwal dan terbit pada tanggal tersebut.
							</p>
						{:else if manualPublishedAt}
							<p class="text-[11px] text-indigo-500 mt-1.5 flex items-center gap-1">
								<CircleCheck class="w-3.5 h-3.5 shrink-0" />
								Backdating: Tanggal lampau diterapkan secara manual.
							</p>
						{/if}
					</div>
				</div>

				<!-- Panel 2: Kategori -->
				<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
					<div class="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
						<span class="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
							<FolderTree class="w-4 h-4 text-indigo-500" />
							Kategori
						</span>
						<button
							type="button"
							onclick={() => showNewCategory = !showNewCategory}
							class="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
						>
							{showNewCategory ? 'Tutup' : '+ Kategori Baru'}
						</button>
					</div>

					<!-- Category list -->
					<div class="space-y-1.5 max-h-48 overflow-y-auto pr-1">
						{#each localCategories as cat}
							<label class="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer text-xs transition-colors">
								<input
									type="radio"
									name="categoryId"
									value={cat.id}
									bind:group={categoryId}
									class="text-indigo-600 focus:ring-indigo-500"
								/>
								<span class="font-medium text-slate-800 dark:text-slate-200">{cat.name}</span>
							</label>
						{/each}
					</div>

					<!-- Inline add category form -->
					{#if showNewCategory}
						<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
							<input
								type="text"
								bind:value={newCatName}
								placeholder={i18n.locale === 'id' ? 'Nama kategori baru...' : 'New category name...'}
								class="w-full px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
							/>
							<button
								type="button"
								onclick={createQuickCategory}
								disabled={newCatLoading || !newCatName.trim()}
								class="w-full py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors disabled:opacity-50"
							>
								{newCatLoading ? 'Menyimpan...' : 'Tambah Kategori'}
							</button>
						</div>
					{/if}
				</div>

				<!-- Panel 3: Tag / Label -->
				<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
					<div class="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
						<TagIcon class="w-4 h-4 text-indigo-500" />
						Tag / Label
					</div>

					<!-- Active tags chips -->
					{#if tags.length > 0}
						<div class="flex flex-wrap gap-1.5">
							{#each tags as t}
								<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-medium">
									#{t}
									<button type="button" onclick={() => removeTag(t)} class="hover:text-indigo-900 cursor-pointer">
										<X class="w-3 h-3" />
									</button>
								</span>
							{/each}
						</div>
					{/if}

					<!-- Input tag -->
					<div class="flex items-center gap-1.5">
						<input
							id="tag-input"
							name="tag-input"
							type="text"
							bind:value={tagInput}
							onkeydown={handleTagKeydown}
							placeholder={i18n.locale === 'id' ? 'Ketik tag lalu tekan Enter...' : 'Type tag and press Enter...'}
							class="w-full px-3 py-1.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
						/>
						<button
							type="button"
							onclick={() => { if (tagInput) addTag(tagInput); }}
							class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer shrink-0"
						>
							Tambah
						</button>
					</div>
				</div>

				<!-- Panel 4: Gambar Unggulan (Featured Image) -->
				<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
					<div class="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
						<ImageIcon class="w-4 h-4 text-indigo-500" />
						Gambar Unggulan (Thumbnail)
					</div>

					<input type="hidden" name="featuredImage" value={featuredImage} />
					<ImageUploader
						bind:value={featuredImage}
						label=""
						category="posts"
						previewShape="landscape"
						placeholder={i18n.locale === 'id' ? 'https://... atau pilih dari Pustaka Media' : 'https://... or choose from Media Library'}
					/>
				</div>

				<!-- Panel 5: Diskusi & Komentar -->
				<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
					<div class="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
						<MessageSquare class="w-4 h-4 text-indigo-500" />
						Pengaturan Diskusi
					</div>

					<label class="flex items-center gap-2.5 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
						<input
							id="allow-comments"
							type="checkbox"
							name="allowComments"
							bind:checked={allowComments}
							class="rounded text-indigo-600 focus:ring-indigo-500"
						/>
						<span class="font-medium">Izinkan komentar pada artikel ini</span>
					</label>
				</div>

				<!-- Panel 6: SEO & Pratinjau Google Snippet -->
				<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
					<div class="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
						<Search class="w-4 h-4 text-indigo-500" />
						Optimasi SEO & Mesin Pencari
					</div>

					<div class="space-y-3">
						<div>
							<div class="flex justify-between text-xs mb-1">
								<label for="meta-title" class="font-medium text-slate-700 dark:text-slate-300">Judul Meta (SEO Title)</label>
								<span class="text-slate-400">{metaTitle.length}/60</span>
							</div>
							<input
								id="meta-title"
								type="text"
								name="metaTitle"
								bind:value={metaTitle}
								placeholder={title || 'Judul artikel default'}
								class="w-full px-3 py-1.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
							/>
						</div>

						<div>
							<div class="flex justify-between text-xs mb-1">
								<label for="meta-desc" class="font-medium text-slate-700 dark:text-slate-300">Deskripsi Meta</label>
								<span class="text-slate-400">{metaDescription.length}/160</span>
							</div>
							<textarea
								id="meta-desc"
								name="metaDescription"
								bind:value={metaDescription}
								rows="2"
								placeholder={i18n.locale === 'id' ? 'Deskripsi cuplikan pencarian Google...' : 'Google search snippet description...'}
								class="w-full p-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
							></textarea>
						</div>
					</div>

					<!-- Live Realistic Google Search Card Preview -->
					<div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
						<span class="text-[11px] font-semibold text-slate-400">Pratinjau Hasil Pencarian Google:</span>
						<div class="p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-xs font-sans text-left space-y-1">
							<div class="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
								<span>{page.url.origin}</span>
								<span>›</span>
								<span>blog</span>
								<span>›</span>
								<span class="text-slate-600 dark:text-slate-300">{slug}</span>
							</div>
							<h4 class="text-sm font-medium text-blue-700 dark:text-blue-400 hover:underline line-clamp-1 leading-snug">
								{seoPreviewTitle}
							</h4>
							<p class="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
								{seoPreviewDesc}
							</p>
						</div>
					</div>
				</div>
			</div>
		</div>
	</form>
</div>

<!-- Confirm Delete Modal -->
<ConfirmModal
	open={deleteModalOpen}
	title="Hapus Artikel"
	message="Apakah Anda yakin ingin menghapus artikel '{data.post.title}'? Tindakan ini tidak dapat dibatalkan."
	confirmText="Ya, Hapus Sekarang"
	cancelText="Batal"
	isDestructive={true}
	onConfirm={async () => {
		try {
			await fetch('?/delete', { method: 'POST' });
			toast.success('Artikel berhasil dihapus.');
			deleteModalOpen = false;
			goto('/posts');
		} catch (err) {
			toast.error('Gagal menghapus artikel.');
		}
	}}
	onCancel={() => deleteModalOpen = false}
/>
