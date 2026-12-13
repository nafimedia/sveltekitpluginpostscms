<script lang="ts">
	import { CodeXml, X } from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		open?: boolean;
		htmlSnippet?: string;
		onInsert: (snippet: string) => void;
	}

	let {
		open = $bindable(false),
		htmlSnippet = $bindable(''),
		onInsert
	}: Props = $props();

	function handleInsert() {
		onInsert(htmlSnippet);
		htmlSnippet = '';
		open = false;
	}
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
		<div class="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4 animate-in zoom-in-95 duration-100">
			<div class="flex items-center justify-between">
				<h3 class="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
					<CodeXml class="w-4 h-4 text-emerald-500" />
					<span>{i18n.locale === 'id' ? 'Sisipkan Potongan Kode HTML' : 'Insert Raw HTML Snippet'}</span>
				</h3>
				<button type="button" onclick={() => (open = false)} class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer" aria-label="Tutup">
					<X class="w-5 h-5" />
				</button>
			</div>

			<div class="space-y-3 text-sm">
				<div>
					<label for="html-snippet-input-field" class="block font-medium text-slate-700 dark:text-slate-300 mb-1 text-xs">
						{i18n.locale === 'id' ? 'Kode HTML (Tag div, table, p, custom style, embed)' : 'HTML Code (div, table, p, custom style, embed)'}
					</label>
					<textarea
						id="html-snippet-input-field"
						name="html-snippet-input"
						bind:value={htmlSnippet}
						rows="6"
						placeholder='<div class="p-4 rounded-xl bg-slate-100"><p>Teks khusus...</p></div>'
						class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-emerald-400 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
						spellcheck="false"
					></textarea>
					<p class="text-[11px] text-slate-400 mt-1">
						{i18n.locale === 'id' ? 'Kode HTML akan langsung disisipkan pada posisi kursor aktif dalam dokumen editor.' : 'HTML code will be inserted directly at active cursor position.'}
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
					onclick={handleInsert}
					class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
				>
					{i18n.locale === 'id' ? 'Sisipkan HTML' : 'Insert HTML'}
				</button>
			</div>
		</div>
	</div>
{/if}

