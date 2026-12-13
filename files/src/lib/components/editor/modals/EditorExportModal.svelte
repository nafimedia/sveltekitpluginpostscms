<script lang="ts">
	import { Download, X, FileText } from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		open?: boolean;
		documentTitle?: string;
		onExport: (format: 'docx' | 'pdf' | 'html', scope: 'section' | 'full') => void;
	}

	let {
		open = $bindable(false),
		documentTitle = '',
		onExport
	}: Props = $props();

	let exportFormat = $state<'docx' | 'pdf' | 'html'>('docx');
	let exportScope = $state<'section' | 'full'>('full');
</script>

{#if open}
	<div class="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
		<div class="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4 animate-in zoom-in-95 duration-150">
			<!-- Header -->
			<div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
				<div class="flex items-center gap-2.5">
					<div class="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
						<Download class="w-4 h-4" />
					</div>
					<div>
						<h3 class="text-sm font-bold text-slate-900 dark:text-white">{i18n.t.annualReports?.exportModalTitle || 'Unduh & Ekspor Naskah'}</h3>
						<p class="text-[11px] text-slate-500 dark:text-slate-400">{i18n.t.annualReports?.exportModalDesc || 'Ekspor dokumen ke format Dokumen DOCX, PDF, atau HTML'}</p>
					</div>
				</div>
				<button
					type="button"
					onclick={() => (open = false)}
					class="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
					aria-label="{i18n.t.common?.close || 'Tutup dialog'}"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- Format Selection -->
			<div class="space-y-2">
				<span class="block text-xs font-semibold text-slate-700 dark:text-slate-300">{i18n.t.annualReports?.chooseExportFormat || 'Pilih Format Unduhan:'}</span>
				<div class="grid grid-cols-3 gap-2.5">
					<button
						type="button"
						onclick={() => (exportFormat = 'docx')}
						class="p-3 rounded-xl border text-left transition-all cursor-pointer {exportFormat === 'docx' ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'}"
					>
						<div class="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center font-bold text-xs mb-2">
							DOCX
						</div>
						<div class="text-xs font-bold leading-tight">{i18n.t.annualReports?.docxFormatTitle || 'Dokumen (.docx)'}</div>
						<div class="text-[10px] text-slate-400 mt-0.5">{i18n.t.annualReports?.docxFormatDesc || 'Dapat diedit penuh'}</div>
					</button>

					<button
						type="button"
						onclick={() => (exportFormat = 'pdf')}
						class="p-3 rounded-xl border text-left transition-all cursor-pointer {exportFormat === 'pdf' ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'}"
					>
						<div class="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center font-bold text-xs mb-2">
							PDF
						</div>
						<div class="text-xs font-bold leading-tight">{i18n.t.annualReports?.pdfFormatTitle || 'Adobe PDF'}</div>
						<div class="text-[10px] text-slate-400 mt-0.5">{i18n.t.annualReports?.pdfFormatDesc || 'Cetak & Arsip siap pakai'}</div>
					</button>

					<button
						type="button"
						onclick={() => (exportFormat = 'html')}
						class="p-3 rounded-xl border text-left transition-all cursor-pointer {exportFormat === 'html' ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'}"
					>
						<div class="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold text-xs mb-2">
							HTML
						</div>
						<div class="text-xs font-bold leading-tight">{i18n.t.annualReports?.htmlFormatTitle || 'Web HTML (.html)'}</div>
						<div class="text-[10px] text-slate-400 mt-0.5">{i18n.t.annualReports?.htmlFormatDesc || 'Tampilan peramban web'}</div>
					</button>
				</div>
			</div>

			<!-- Document Scope Info -->
			{#if documentTitle}
				<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
					<FileText class="w-4 h-4 text-slate-400 shrink-0" />
					<div class="truncate">
						<span class="text-slate-400">Dokumen:</span>
						<strong class="text-slate-900 dark:text-white ml-1 font-semibold">{documentTitle}</strong>
					</div>
				</div>
			{/if}

			<!-- Footer Buttons -->
			<div class="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
				<button
					type="button"
					onclick={() => (open = false)}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
				>
					{i18n.t.common?.cancel || 'Batal'}
				</button>
				<button
					type="button"
					onclick={() => {
						open = false;
						onExport(exportFormat, exportScope);
					}}
					class="px-4 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
				>
					<Download class="w-3.5 h-3.5" />
					<span>{i18n.t.annualReports?.downloadDocumentBtn || 'Unduh Berkas'}</span>
				</button>
			</div>
		</div>
	</div>
{/if}
