<script lang="ts">
	import { Image as ImageIcon, X, FolderSync } from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		open?: boolean;
		imageUrl?: string;
		imageAlt?: string;
		onOpenMediaPicker: () => void;
		onDirectFileUpload: (file: File) => void;
		onApply: (url: string, alt: string) => void;
	}

	let {
		open = $bindable(false),
		imageUrl = $bindable(''),
		imageAlt = $bindable(''),
		onOpenMediaPicker,
		onDirectFileUpload,
		onApply
	}: Props = $props();

	function handleApply() {
		onApply(imageUrl, imageAlt);
		open = false;
	}
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
		<div class="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4 animate-in zoom-in-95 duration-100">
			<div class="flex items-center justify-between">
				<h3 class="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
					<ImageIcon class="w-4 h-4 text-indigo-500" />
					<span>{i18n.locale === 'id' ? 'Sisipkan Gambar' : 'Insert Image'}</span>
				</h3>
				<button type="button" onclick={() => (open = false)} class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer" aria-label="Tutup">
					<X class="w-5 h-5" />
				</button>
			</div>

			<div class="space-y-3 text-sm">
				<div>
					<div class="flex items-center justify-between mb-1">
						<label for="img-url-input" class="block font-medium text-slate-700 dark:text-slate-300 text-xs">
							{i18n.locale === 'id' ? 'URL Gambar' : 'Image URL'}
						</label>
						<button
							type="button"
							onclick={() => {
								open = false;
								onOpenMediaPicker();
							}}
							class="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
						>
							<FolderSync class="w-3.5 h-3.5" />
							<span>{i18n.locale === 'id' ? 'Pilih dari Pustaka Media' : 'Choose from Media Library'}</span>
						</button>
					</div>
					<input
						id="img-url-input"
						name="img-url"
						type="url"
						bind:value={imageUrl}
						placeholder="https://... atau /uploads/..."
						class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
					/>
				</div>
				<div>
					<label for="img-alt-input" class="block font-medium text-slate-700 dark:text-slate-300 mb-1 text-xs">
						{i18n.locale === 'id' ? 'Teks Keterangan (Alt Text)' : 'Alternative Text (Alt Text)'}
					</label>
					<input
						id="img-alt-input"
						name="img-alt"
						type="text"
						bind:value={imageAlt}
						placeholder={i18n.locale === 'id' ? 'Deskripsi gambar untuk aksesibilitas & SEO' : 'Image description for accessibility & SEO'}
						class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
					/>
				</div>
				<div class="pt-2 border-t border-slate-100 dark:border-slate-800">
					<label for="direct-img-file-input" class="block font-medium text-slate-700 dark:text-slate-300 mb-1 text-xs">
						{i18n.locale === 'id' ? 'Atau Unggah Langsung dari Perangkat' : 'Or Upload Directly from Device'}
					</label>
					<input
						id="direct-img-file-input"
						name="direct-img-file"
						type="file"
						accept="image/*"
						onchange={(e) => {
							const file = (e.target as HTMLInputElement).files?.[0];
							if (file) {
								open = false;
								onDirectFileUpload(file);
							}
						}}
						class="w-full text-xs text-slate-500 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 dark:file:bg-indigo-950 dark:file:text-indigo-300 hover:file:bg-indigo-100 dark:hover:file:bg-indigo-900 transition-colors cursor-pointer"
					/>
				</div>
			</div>

			<div class="flex items-center justify-end gap-2 pt-2">
				<button
					type="button"
					onclick={() => (open = false)}
					class="px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
				>
					{i18n.locale === 'id' ? 'Batal' : 'Cancel'}
				</button>
				<button
					type="button"
					onclick={handleApply}
					class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
				>
					{i18n.locale === 'id' ? 'Tambahkan Gambar' : 'Add Image'}
				</button>
			</div>
		</div>
	</div>
{/if}

