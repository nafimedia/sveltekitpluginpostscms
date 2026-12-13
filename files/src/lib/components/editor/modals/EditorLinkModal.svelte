<script lang="ts">
	import { Link as LinkIcon, X } from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		open?: boolean;
		linkUrl?: string;
		linkText?: string;
		linkOpenNewTab?: boolean;
		isLinkActive?: boolean;
		onApply: (url: string, text: string, openNewTab: boolean) => void;
		onRemove: () => void;
	}

	let {
		open = $bindable(false),
		linkUrl = $bindable(''),
		linkText = $bindable(''),
		linkOpenNewTab = $bindable(false),
		isLinkActive = false,
		onApply,
		onRemove
	}: Props = $props();

	function handleApply() {
		onApply(linkUrl, linkText, linkOpenNewTab);
		open = false;
	}

	function handleRemove() {
		onRemove();
		open = false;
	}
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
		<div class="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4 animate-in zoom-in-95 duration-100">
			<div class="flex items-center justify-between">
				<h3 class="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
					<LinkIcon class="w-4 h-4 text-indigo-500" />
					<span>{i18n.locale === 'id' ? 'Sisipkan / Sunting Tautan' : 'Insert / Edit Link'}</span>
				</h3>
				<button type="button" onclick={() => (open = false)} class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer" aria-label="Tutup">
					<X class="w-5 h-5" />
				</button>
			</div>

			<div class="space-y-3 text-sm">
				<div>
					<label for="link-url-input" class="block font-medium text-slate-700 dark:text-slate-300 mb-1 text-xs">
						{i18n.locale === 'id' ? 'URL Tujuan' : 'Destination URL'}
					</label>
					<input
						id="link-url-input"
						name="link-url"
						type="url"
						bind:value={linkUrl}
						placeholder="https://example.com atau /p/nama-halaman"
						class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
					/>
				</div>
				<div>
					<label for="link-text-input" class="block font-medium text-slate-700 dark:text-slate-300 mb-1 text-xs">
						{i18n.locale === 'id' ? 'Teks Tautan (Opsional jika ada teks terpilih)' : 'Link Text (Optional if text is selected)'}
					</label>
					<input
						id="link-text-input"
						name="link-text"
						type="text"
						bind:value={linkText}
						placeholder={i18n.locale === 'id' ? 'Teks yang dapat diklik' : 'Clickable text'}
						class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
					/>
				</div>
				<label class="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer pt-1">
					<input id="link-open-new-tab-input" name="link-open-new-tab" type="checkbox" bind:checked={linkOpenNewTab} class="rounded text-indigo-600 focus:ring-indigo-500" />
					<span>{i18n.locale === 'id' ? 'Buka di tab baru (target="_blank")' : 'Open in new tab (target="_blank")'}</span>
				</label>
			</div>

			<div class="flex items-center justify-between pt-2">
				{#if isLinkActive}
					<button
						type="button"
						onclick={handleRemove}
						class="px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
					>
						{i18n.locale === 'id' ? 'Hapus Tautan' : 'Remove Link'}
					</button>
				{:else}
					<div></div>
				{/if}
				<div class="flex items-center gap-2">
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
						{i18n.locale === 'id' ? 'Terapkan' : 'Apply'}
					</button>
				</div>
			</div>
		</div>
	</div>
{/if}

