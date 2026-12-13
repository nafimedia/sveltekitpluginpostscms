<script lang="ts">
	import { Table as TableIcon, X } from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		open?: boolean;
		rows?: number;
		cols?: number;
		onInsert: (rows: number, cols: number) => void;
	}

	let {
		open = $bindable(false),
		rows = $bindable(3),
		cols = $bindable(3),
		onInsert
	}: Props = $props();

	function handleInsert() {
		onInsert(rows, cols);
		open = false;
	}
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
		<div class="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4 animate-in zoom-in-95 duration-100">
			<div class="flex items-center justify-between">
				<h3 class="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
					<TableIcon class="w-4 h-4 text-indigo-500" />
					<span>{i18n.locale === 'id' ? 'Buat Tabel Baru' : 'Create New Table'}</span>
				</h3>
				<button type="button" onclick={() => (open = false)} class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer" aria-label="Tutup">
					<X class="w-5 h-5" />
				</button>
			</div>

			<div class="grid grid-cols-2 gap-3 text-sm">
				<div>
					<label for="table-rows-input" class="block font-medium text-slate-700 dark:text-slate-300 mb-1 text-xs">
						{i18n.locale === 'id' ? 'Jumlah Baris' : 'Row Count'}
					</label>
					<input
						id="table-rows-input"
						name="table-rows"
						type="number"
						min="1"
						max="30"
						bind:value={rows}
						class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs font-mono"
					/>
				</div>
				<div>
					<label for="table-cols-input" class="block font-medium text-slate-700 dark:text-slate-300 mb-1 text-xs">
						{i18n.locale === 'id' ? 'Jumlah Kolom' : 'Column Count'}
					</label>
					<input
						id="table-cols-input"
						name="table-cols"
						type="number"
						min="1"
						max="15"
						bind:value={cols}
						class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs font-mono"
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
					onclick={handleInsert}
					class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
				>
					{i18n.locale === 'id' ? 'Sisipkan Tabel' : 'Insert Table'}
				</button>
			</div>
		</div>
	</div>
{/if}

