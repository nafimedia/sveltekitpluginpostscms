<script lang="ts">
	import { Video, X } from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		open?: boolean;
		youtubeUrl?: string;
		onApply: (url: string) => void;
	}

	let {
		open = $bindable(false),
		youtubeUrl = $bindable(''),
		onApply
	}: Props = $props();

	function handleApply() {
		onApply(youtubeUrl);
		open = false;
	}
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
		<div class="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4 animate-in zoom-in-95 duration-100">
			<div class="flex items-center justify-between">
				<h3 class="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
					<Video class="w-4 h-4 text-rose-500" />
					<span>{i18n.locale === 'id' ? 'Sematkan Video YouTube' : 'Embed YouTube Video'}</span>
				</h3>
				<button type="button" onclick={() => (open = false)} class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer" aria-label="Tutup">
					<X class="w-5 h-5" />
				</button>
			</div>

			<div class="space-y-3 text-sm">
				<div>
					<label for="yt-url-input" class="block font-medium text-slate-700 dark:text-slate-300 mb-1 text-xs">
						{i18n.locale === 'id' ? 'Tautan Video YouTube' : 'YouTube Video Link'}
					</label>
					<input
						id="yt-url-input"
						name="yt-url"
						type="url"
						bind:value={youtubeUrl}
						placeholder="misal: https://www.youtube.com/watch?v=dQw4w9WgXcQ"
						class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
					/>
					<p class="text-[11px] text-slate-400 mt-1">
						{i18n.locale === 'id' ? 'Mendukung tautan standar YouTube, youtube.com/shorts, atau format singkat youtu.be.' : 'Supports standard YouTube links, youtube.com/shorts, or short youtu.be links.'}
					</p>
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
					class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
				>
					{i18n.locale === 'id' ? 'Sematkan Video' : 'Embed Video'}
				</button>
			</div>
		</div>
	</div>
{/if}

