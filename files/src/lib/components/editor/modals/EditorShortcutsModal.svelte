<script lang="ts">
	import { Keyboard, X, Sparkles, Command } from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		open?: boolean;
	}

	let { open = $bindable(false) }: Props = $props();

	const shortcutGroups = [
		{
			titleKey: 'categoryTextFormatting',
			fallback: 'Pemformatan Teks',
			items: [
				{ label: 'Tebal (Bold)', keys: ['Ctrl', 'B'] },
				{ label: 'Miring (Italic)', keys: ['Ctrl', 'I'] },
				{ label: 'Garis Bawah (Underline)', keys: ['Ctrl', 'U'] },
				{ label: 'Salin Gaya (Format Painter)', keys: ['Ctrl', 'Alt', 'C'] },
				{ label: 'Terapkan Gaya Tersalin', keys: ['Ctrl', 'Alt', 'V'] },
				{ label: 'Sisipkan Tautan (Link)', keys: ['Ctrl', 'K'] },
				{ label: 'Hapus Pemformatan', keys: ['Ctrl', '\\'] }
			]
		},
		{
			titleKey: 'categoryParagraph',
			fallback: 'Paragraf & Perataan',
			items: [
				{ label: 'Rata Kiri (Align Left)', keys: ['Ctrl', 'Shift', 'L'] },
				{ label: 'Rata Tengah (Align Center)', keys: ['Ctrl', 'Shift', 'E'] },
				{ label: 'Rata Kanan (Align Right)', keys: ['Ctrl', 'Shift', 'R'] },
				{ label: 'Rata Kanan-Kiri (Justify)', keys: ['Ctrl', 'Shift', 'J'] },
				{ label: 'Teks Normal (Paragraph)', keys: ['Ctrl', 'Alt', '0'] },
				{ label: 'Judul Bab 1 (Heading 1)', keys: ['Ctrl', 'Alt', '1'] },
				{ label: 'Sub-Judul 2 (Heading 2)', keys: ['Ctrl', 'Alt', '2'] }
			]
		},
		{
			titleKey: 'categoryDocumentTools',
			fallback: 'Alat Dokumen & Tata Letak',
			items: [
				{ label: 'Urungkan (Undo)', keys: ['Ctrl', 'Z'] },
				{ label: 'Ulangi (Redo)', keys: ['Ctrl', 'Y'] },
				{ label: 'Pemisah Halaman (Page Break)', keys: ['Ctrl', 'Enter'] },
				{ label: 'Cetak Lembar Dokumen', keys: ['Ctrl', 'P'] },
				{ label: 'Simpan Naskah ke Cloud', keys: ['Ctrl', 'S'] },
				{ label: 'Bantuan Pintasan Ini', keys: ['Ctrl', '/'] }
			]
		},
		{
			titleKey: 'categoryCollaboration',
			fallback: 'Kolaborasi & Asisten',
			items: [
				{ label: 'Beri Catatan & Komentar', keys: ['Ctrl', 'Alt', 'M'] },
				{ label: 'Daftar Berbutir (Bullet List)', keys: ['Ctrl', 'Shift', '8'] },
				{ label: 'Daftar Bernomor (Numbered List)', keys: ['Ctrl', 'Shift', '7'] },
				{ label: 'Daftar Checklist Tugas', keys: ['Ctrl', 'Shift', '9'] }
			]
		}
	];
</script>

{#if open}
	<div class="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
		<div class="relative w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-150">
			<!-- Header -->
			<div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
				<div class="flex items-center gap-2.5">
					<div class="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
						<Keyboard class="w-4 h-4" />
					</div>
					<div>
						<h3 class="text-sm font-bold text-slate-900 dark:text-white">
							{i18n.t.annualReports?.keyboardShortcutsTitle || 'Pintasan Papan Ketik'}
						</h3>
						<p class="text-[11px] text-slate-500 dark:text-slate-400">
							{i18n.t.annualReports?.keyboardShortcutsDesc || 'Daftar kombinasi tombol cepat untuk mempercepat penyusunan naskah'}
						</p>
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

			<!-- Shortcuts Grid -->
			<div class="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto pr-1 py-3 flex-1">
				{#each shortcutGroups as group}
					<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-2">
						<span class="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
							{((i18n.t.annualReports as any)?.[group.titleKey]) || group.fallback}
						</span>
						<div class="space-y-1.5">
							{#each group.items as item}
								<div class="flex items-center justify-between text-xs py-0.5">
									<span class="text-slate-700 dark:text-slate-300 font-medium truncate pr-2">
										{item.label}
									</span>
									<div class="flex items-center gap-1 shrink-0">
										{#each item.keys as k}
											<kbd class="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-2xs">
												{k}
											</kbd>
										{/each}
									</div>
								</div>
							{/each}
						</div>
					</div>
				{/each}
			</div>

			<!-- Footer Note -->
			<div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
				<span class="text-[11px]">
					Tips: Tekan <kbd class="px-1 py-0.2 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-mono">Esc</kbd> untuk menutup jendela ini.
				</span>
				<button
					type="button"
					onclick={() => (open = false)}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
				>
					{i18n.t.common?.close || 'Tutup'}
				</button>
			</div>
		</div>
	</div>
{/if}

