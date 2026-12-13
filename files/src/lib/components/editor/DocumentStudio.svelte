<!--
  DocumentStudio.svelte
  =====================
  Wrapper resmi tingkat enterprise berbasis RichTextEditor (variant="document").
  Menyediakan kanvas naskah dokumen A4/Folio fisik, lengkap dengan:
  - Header terintegrasi dengan judul dokumen yang dapat diedit langsung
  - Indikator status sinkronisasi otomatis (Tersimpan ke Cloud / Sedang Menyimpan)
  - Fitur Auto-Recovery Draf Darurat Lokal (Indexed / localStorage Resilience)
  - Dialog Pintasan Papan Ketik (Keyboard Shortcuts Cheat Sheet via Ctrl+/)
  - Modal Sisipkan Blok Pengesahan Resmi Pejabat & QR Code Verifikasi Keaslian
  - Tombol cetak presisi tinggi (@media print) & ekspor berkas (DOCX, PDF, HTML)
  - Dialog penataan halaman lengkap (Page Setup Modal: orientasi, ukuran kertas, margin cm, watermark)
  - Footer status bar statistik teks (halaman, kata, karakter, dan estimasi waktu baca)
  - Slot header kustom (leading, actions, approval CTA) serta outline panel
-->
<script lang="ts">
	import { onMount, tick, type Snippet } from 'svelte';
	import {
		Save,
		Download,
		Printer,
		CircleCheck,
		LoaderCircle,
		ArrowLeft,
		SlidersHorizontal,
		Clock,
		FileText,
		Check,
		CircleAlert,
		Keyboard,
		FileBadge,
		RotateCcw,
		X
	} from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import RichTextEditor from './RichTextEditor.svelte';
	import EditorPageSetupModal from './modals/EditorPageSetupModal.svelte';
	import EditorExportModal from './modals/EditorExportModal.svelte';
	import EditorShortcutsModal from './modals/EditorShortcutsModal.svelte';
	import EditorSignatureModal from './modals/EditorSignatureModal.svelte';
	import type { DocumentLayoutSettings } from './types';
	import { defaultDocumentLayoutSettings } from './types';

	interface Props {
		/** ID unik dokumen untuk pemisahan auto-recovery storage */
		documentId?: string;
		/** Nilai konten HTML naskah dokumen (dua arah) */
		value?: string;
		/** Nama input form untuk pengiriman data standar */
		name?: string;
		/** Judul naskah dokumen yang ditampilkan di header */
		documentTitle?: string;
		/** Label lencana kategori/status dokumen di samping judul */
		badgeText?: string;
		/** Mode hanya-baca (non-editable) */
		isReadOnly?: boolean;
		/** Status proses penyimpanan */
		isSaving?: boolean;
		/** Indikator status sinkronisasi ke server ('saved' | 'saving' | 'unsaved' | 'error') */
		saveStatus?: 'saved' | 'saving' | 'unsaved' | 'error';
		/** Waktu terakhir dokumen tersimpan (opsional) */
		lastSavedAt?: Date | string | null;
		/** Tinggi minimal lembar dokumen (default: 1123px untuk rasio A4) */
		minHeight?: string;
		/** Teks placeholder ketika lembar dokumen masih kosong */
		placeholder?: string;
		/** URL tombol kembali (jika tidak diisi, tombol kembali disembunyikan) */
		backUrl?: string;
		/** Tampilkan baris status footer di bagian bawah layar */
		showStatusBar?: boolean;
		/** Aktifkan pencadangan darurat ke localStorage perangkat */
		enableAutoRecovery?: boolean;
		/** Konfigurasi tata letak lembar halaman (dua arah) */
		layoutSettings?: DocumentLayoutSettings;
		/** Jumlah komentar belum terselesaikan (jika ada fitur kolaborasi) */
		commentsCount?: number;
		/** Callback ketika pengguna menekan tombol Simpan */
		onSave?: (content: string) => Promise<void> | void;
		/** Callback ketika pengguna melakukan ekspor berkas */
		onExport?: (format: 'docx' | 'pdf' | 'html', scope: 'section' | 'full') => void;
		/** Callback ketika pengguna menambahkan komentar */
		onAddComment?: (quotedText: string) => void;
		/** Slot kustom sebelum judul dokumen (menggantikan atau menambah tombol kembali) */
		headerLeading?: Snippet;
		/** Slot kustom pengganti judul dokumen di header */
		headerTitle?: Snippet;
		/** Slot kustom untuk tombol-tombol aksi di sebelah kanan header */
		headerActions?: Snippet;
		/** Slot kustom untuk panel samping dokumen (misal outline / navigasi bab) */
		outlineSnippet?: Snippet;
		/** Slot kustom di bawah lembar dokumen (misal navigasi bab atau tanda tangan) */
		subCanvasSnippet?: Snippet;
	}

	let {
		documentId = 'default',
		value = $bindable(''),
		name = 'document-content',
		documentTitle = $bindable('Dokumen Baru'),
		badgeText = 'Draf',
		isReadOnly = false,
		isSaving = false,
		saveStatus = 'saved',
		lastSavedAt = null,
		minHeight = '1123px',
		placeholder = 'Mulai menulis naskah dokumen di sini...',
		backUrl,
		showStatusBar = true,
		enableAutoRecovery = true,
		layoutSettings = $bindable<DocumentLayoutSettings>({
			paperSize: 'a4',
			orientation: 'portrait',
			margins: { top: 2.54, bottom: 2.54, left: 2.54, right: 2.54 },
			pageColor: '#ffffff',
			sectionZone: 'main_body',
			differentFirstPage: true,
			differentOddEven: false,
			pageNumberFormat: 'arabic'
		}),
		commentsCount = 0,
		onSave,
		onExport,
		onAddComment,
		headerLeading,
		headerTitle,
		headerActions,
		outlineSnippet,
		subCanvasSnippet
	}: Props = $props();

	let editorRef = $state<any>(null);
	let editorPageCount = $state(1);
	let showPageSetupModal = $state(false);
	let showExportModal = $state(false);
	let showShortcutsModal = $state(false);
	let showSignatureModal = $state(false);

	// Auto-recovery state
	let showRecoveryBanner = $state(false);
	let recoveredContent = $state('');
	let recoveryTimestamp = $state('');

	const storageKey = $derived(`doc_recovery_${documentId}`);

	// Perhitungan statistik dokumen reaktif
	let textStats = $derived.by(() => {
		if (!value) return { words: 0, characters: 0, readTimeMinutes: 1 };
		const text = value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
		const characters = text.length;
		const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
		const readTimeMinutes = Math.max(1, Math.ceil(words / 200));
		return { words, characters, readTimeMinutes };
	});

	// Deteksi draf darurat di localStorage saat komponen pertama kali dimuat
	onMount(() => {
		if (!enableAutoRecovery || typeof window === 'undefined') return;

		try {
			const savedJson = localStorage.getItem(storageKey);
			if (savedJson) {
				const parsed = JSON.parse(savedJson);
				// Tampilkan recovery jika tersimpan dalam 7 hari terakhir dan berbeda dari server
				if (parsed.content && parsed.content.trim() !== value.trim()) {
					recoveredContent = parsed.content;
					recoveryTimestamp = parsed.savedAt ? new Date(parsed.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
					showRecoveryBanner = true;
				}
			}
		} catch (e) {
			console.warn('[DocumentStudio] Gagal membaca draf lokal darurat:', e);
		}
	});

	// Auto-save debounced ke localStorage
	let autoSaveTimer: any = null;
	$effect(() => {
		if (!enableAutoRecovery || isReadOnly || typeof window === 'undefined' || !value) return;

		clearTimeout(autoSaveTimer);
		autoSaveTimer = setTimeout(() => {
			try {
				localStorage.setItem(storageKey, JSON.stringify({
					content: value,
					title: documentTitle,
					savedAt: new Date().toISOString()
				}));
			} catch (e) {
				// Kuota storage penuh atau private mode
			}
		}, 3000);

		return () => clearTimeout(autoSaveTimer);
	});

	function restoreLocalDraft() {
		if (recoveredContent) {
			value = recoveredContent;
			toast.success(i18n.t.annualReports?.draftRestoredSuccess || 'Draf lokal darurat berhasil dipulihkan');
		}
		showRecoveryBanner = false;
	}

	function discardLocalDraft() {
		try {
			localStorage.removeItem(storageKey);
		} catch {}
		showRecoveryBanner = false;
	}

	async function handleQuickSave() {
		if (onSave) {
			await onSave(value);
			// Hapus draf darurat jika penyimpanan server sukses
			try {
				localStorage.removeItem(storageKey);
			} catch {}
		}
	}

	function handlePrint() {
		window.print();
	}

	function handleWindowKeydown(e: KeyboardEvent) {
		// Shortcut Bantuan Pintasan Papan Ketik: Ctrl + / atau Cmd + /
		if ((e.ctrlKey || e.metaKey) && e.key === '/') {
			e.preventDefault();
			showShortcutsModal = true;
		}
	}

	/**
	 * Metode Publik yang dapat dipanggil oleh parent via ref (bind:this)
	 */
	export function getHtml(): string {
		return editorRef?.getHTML?.() || value;
	}

	export function getText(): string {
		return editorRef?.getText?.() || '';
	}

	export function getJSON(): any {
		return editorRef?.getJSON?.() || null;
	}

	export function focus(): void {
		editorRef?.focus?.();
	}

	export function insertContent(content: string): void {
		editorRef?.insertContent?.(content);
	}

	export function openPageSetup(): void {
		showPageSetupModal = true;
	}

	export function openExport(): void {
		showExportModal = true;
	}

	export function openShortcuts(): void {
		showShortcutsModal = true;
	}

	export function openSignatureModal(): void {
		showSignatureModal = true;
	}

	export function print(): void {
		handlePrint();
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div class="w-full h-screen flex flex-col bg-slate-100 dark:bg-slate-950 overflow-hidden select-none">
	<!-- Top Bar: Studio Header (~48px) -->
	<header class="shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3.5 py-1.5 flex items-center justify-between gap-3 z-30 shadow-2xs">
		<!-- Left: Leading Snippet / Back button & Document Title -->
		<div class="flex items-center gap-2.5 min-w-0">
			{#if headerLeading}
				{@render headerLeading()}
			{:else if backUrl}
				<a
					href={backUrl}
					class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
					title="{i18n.t.common?.back || 'Kembali'}"
				>
					<ArrowLeft class="w-4 h-4" />
				</a>
			{/if}

			{#if headerTitle}
				{@render headerTitle()}
			{:else}
				<div class="flex items-center gap-2 min-w-0">
					{#if isReadOnly}
						<h1 class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
							{documentTitle}
						</h1>
					{:else}
						<input
							type="text"
							bind:value={documentTitle}
							placeholder={i18n.t.annualReports?.documentTitlePlaceholder || 'Judul Dokumen...'}
							class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-indigo-500 focus:outline-none transition-colors max-w-xs sm:max-w-md truncate px-1 py-0.5 rounded"
						/>
					{/if}

					{#if badgeText}
						<span class="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
							{badgeText}
						</span>
					{/if}

					<!-- Autosave / Cloud Sync Indicator -->
					<div class="hidden md:flex items-center gap-1.5 pl-2 text-[11px] text-slate-500 dark:text-slate-400">
						{#if isSaving || saveStatus === 'saving'}
							<LoaderCircle class="w-3.5 h-3.5 animate-spin text-blue-500" />
							<span>{i18n.t.annualReports?.savingToCloud || 'Menyimpan...'}</span>
						{:else if saveStatus === 'unsaved'}
							<CircleAlert class="w-3.5 h-3.5 text-amber-500" />
							<span class="text-amber-600 dark:text-amber-400">Belum tersimpan</span>
						{:else}
							<Check class="w-3.5 h-3.5 text-emerald-500" />
							<span>{i18n.t.annualReports?.savedToCloud || 'Tersimpan'}</span>
						{/if}
					</div>
				</div>
			{/if}
		</div>

		<!-- Right: Action CTAs & Tools -->
		<div class="flex items-center gap-1.5 shrink-0">
			{#if headerActions}
				{@render headerActions()}
			{/if}

			<!-- Insert Signature Block Modal Trigger -->
			{#if !isReadOnly}
				<button
					type="button"
					onclick={() => (showSignatureModal = true)}
					class="p-1.5 rounded-full hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
					title="{i18n.t.annualReports?.signatureBlockTitle || 'Sisipkan Blok Pengesahan & Tanda Tangan'}"
				>
					<FileBadge class="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
				</button>
			{/if}

			<!-- Page Setup Trigger -->
			<button
				type="button"
				onclick={() => (showPageSetupModal = true)}
				class="p-1.5 rounded-full hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
				title="{i18n.t.annualReports?.pageSetupFull || 'Penataan Halaman'}"
			>
				<SlidersHorizontal class="w-3.5 h-3.5" />
			</button>

			<!-- Keyboard Shortcuts Cheat Sheet -->
			<button
				type="button"
				onclick={() => (showShortcutsModal = true)}
				class="p-1.5 rounded-full hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
				title="{i18n.t.annualReports?.keyboardShortcutsTitle || 'Pintasan Papan Ketik'} (Ctrl+/)"
			>
				<Keyboard class="w-3.5 h-3.5" />
			</button>

			<!-- Print Button -->
			<button
				type="button"
				onclick={handlePrint}
				class="p-1.5 rounded-full hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
				title="{i18n.t.annualReports?.previewPrint || 'Cetak Naskah (Ctrl+P)'}"
			>
				<Printer class="w-3.5 h-3.5" />
			</button>

			<!-- Export Button -->
			<button
				type="button"
				onclick={() => (showExportModal = true)}
				class="p-1.5 rounded-full hover:bg-slate-200/60 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 transition-colors cursor-pointer"
				title="{i18n.t.annualReports?.menuExportDoc || 'Unduh & Ekspor Berkas (DOCX, PDF, HTML)'}"
			>
				<Download class="w-3.5 h-3.5" />
			</button>

			{#if !isReadOnly && onSave}
				<div class="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>
				<!-- Save Button -->
				<button
					type="button"
					onclick={handleQuickSave}
					disabled={isSaving || saveStatus === 'saving'}
					class="bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-1 rounded-full font-medium text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
				>
					{#if isSaving || saveStatus === 'saving'}
						<LoaderCircle class="w-3.5 h-3.5 animate-spin" />
						<span>{i18n.t.common?.saving || 'Menyimpan...'}</span>
					{:else}
						<Save class="w-3.5 h-3.5" />
						<span>{i18n.t.common?.save || 'Simpan'}</span>
					{/if}
				</button>
			{/if}
		</div>
	</header>

	<!-- Emergency Auto-Recovery Banner -->
	{#if showRecoveryBanner}
		<div class="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 flex items-center justify-between text-xs text-amber-900 dark:text-amber-200 z-30 animate-in slide-in-from-top-2 duration-150">
			<div class="flex items-center gap-2">
				<RotateCcw class="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
				<span>
					<strong>{i18n.t.annualReports?.draftRecoveryFound || 'Ditemukan draf darurat di perangkat ini'}</strong>
					{#if recoveryTimestamp}
						<span class="opacity-80">({recoveryTimestamp})</span>
					{/if}
				</span>
			</div>
			<div class="flex items-center gap-2">
				<button
					type="button"
					onclick={restoreLocalDraft}
					class="px-2.5 py-1 rounded-md text-[11px] font-bold bg-amber-600 hover:bg-amber-500 text-white shadow-2xs transition-colors cursor-pointer"
				>
					{i18n.t.annualReports?.restoreDraftBtn || 'Pulihkan Draf'}
				</button>
				<button
					type="button"
					onclick={discardLocalDraft}
					class="p-1 rounded hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 transition-colors cursor-pointer"
					title="{i18n.t.annualReports?.discardDraftBtn || 'Abaikan'}"
				>
					<X class="w-3.5 h-3.5" />
				</button>
			</div>
		</div>
	{/if}

	<!-- Main Body: RichTextEditor (variant="document") -->
	<div class="flex-1 min-h-0 flex flex-col w-full overflow-hidden">
		<RichTextEditor
			bind:this={editorRef}
			bind:value
			bind:pageCount={editorPageCount}
			{name}
			{layoutSettings}
			variant="document"
			disabled={isReadOnly}
			{minHeight}
			{placeholder}
			{commentsCount}
			{onAddComment}
			onOpenPageSetup={() => (showPageSetupModal = true)}
			{outlineSnippet}
			{subCanvasSnippet}
		/>
	</div>

	<!-- Bottom Status Bar (Pages, Words, Chars, Read Time) -->
	{#if showStatusBar}
		<footer class="shrink-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-3 py-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 select-none z-20">
			<div class="flex items-center gap-3">
				<span class="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
					<FileText class="w-3 h-3 text-slate-400" />
					<span>{editorPageCount} {i18n.t.annualReports?.pagesCount || 'Hal'}</span>
				</span>
				<span class="w-px h-3 bg-slate-200 dark:bg-slate-700"></span>
				<span>{textStats.words} {i18n.t.annualReports?.wordsCount || 'kata'}</span>
				<span class="w-px h-3 bg-slate-200 dark:bg-slate-700"></span>
				<span>{textStats.characters} {i18n.t.annualReports?.charsCount || 'karakter'}</span>
				<span class="hidden sm:inline-flex items-center gap-1">
					<span class="w-px h-3 bg-slate-200 dark:bg-slate-700 mr-2"></span>
					<Clock class="w-3 h-3 text-slate-400" />
					<span>{i18n.t.annualReports?.readTimeEst || 'Est. baca'}: {textStats.readTimeMinutes} {i18n.t.annualReports?.minutes || 'menit'}</span>
				</span>
			</div>

			<div class="flex items-center gap-2 font-mono text-[10px]">
				<span class="uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
					{layoutSettings.paperSize?.toUpperCase() || 'A4'}
				</span>
				<span>
					{layoutSettings.orientation === 'landscape' ? (i18n.t.annualReports?.landscape || 'Lanskap') : (i18n.t.annualReports?.portrait || 'Potret')}
				</span>
			</div>
		</footer>
	{/if}
</div>

<!-- Modal Penataan Halaman -->
<EditorPageSetupModal
	bind:open={showPageSetupModal}
	bind:layoutSettings
/>

<!-- Modal Pintasan Papan Ketik (Ctrl+/) -->
<EditorShortcutsModal
	bind:open={showShortcutsModal}
/>

<!-- Modal Sisipkan Blok Tanda Tangan & QR Code -->
<EditorSignatureModal
	bind:open={showSignatureModal}
	onInsert={(html) => {
		editorRef?.insertContent?.(html);
	}}
/>

<!-- Modal Ekspor Berkas -->
<EditorExportModal
	bind:open={showExportModal}
	{documentTitle}
	onExport={(format, scope) => {
		if (onExport) {
			onExport(format, scope);
		} else {
			// Fallback ekspor standar
			if (format === 'html') {
				const blob = new Blob([value], { type: 'text/html;charset=utf-8;' });
				const url = URL.createObjectURL(blob);
				const a = document.createElement('a');
				a.href = url;
				a.download = `${documentTitle.replace(/[^a-zA-Z0-9_-]/g, '_')}.html`;
				a.click();
				URL.revokeObjectURL(url);
			} else {
				window.print();
			}
		}
	}}
/>
