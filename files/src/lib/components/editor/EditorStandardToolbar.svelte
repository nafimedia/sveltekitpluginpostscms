<script lang="ts">
	import {
		Undo, Redo, PaintRoller, Heading1, Heading2, Heading3, Bold, Italic,
		Underline as UnderlineIcon, Strikethrough, Palette, Highlighter, ChevronDown,
		AlignLeft as TextAlignStart, AlignCenter as TextAlignCenter, AlignRight as TextAlignEnd,
		AlignJustify as TextAlignJustify, ListTodo, List, ListOrdered, Link as LinkIcon,
		Image as ImageIcon, Video, Table as TableIcon, Info, CodeXml, Minus, BookOpen,
		MessageSquare, Eraser, Bot, FolderSync, Copy, TableProperties, TableCellsMerge, Trash
	} from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		editor: any;
		isHtmlMode?: boolean;
		formatPainterActive?: boolean;
		commentsCount?: number;
		textColors?: Array<{ label: string; value: string }>;
		highlightColors?: Array<{ label: string; value: string; bgClass: string }>;
		onCopyFormat?: (persistent: boolean) => void;
		onCancelFormatPainter?: () => void;
		onApplyTextColor?: (color: string) => void;
		onApplyHighlightColor?: (color: string) => void;
		onInsertCallout?: (type: 'info' | 'success' | 'warning' | 'danger') => void;
		onOpenLinkModal?: () => void;
		onOpenImageModal?: () => void;
		onOpenYoutubeModal?: () => void;
		onOpenTableModal?: () => void;
		onOpenInsertHtmlModal?: () => void;
		onInsertFootnote?: () => void;
		onTriggerComment?: () => void;
		onOpenAiModal?: () => void;
		onToggleHtmlMode?: () => void;
		onPrettifyHtml?: () => void;
		onCopyHtmlSource?: () => void;
		onIsActive?: (nameOrAttrs: any, attrs?: any) => boolean;
		onIsTableActive?: () => boolean;
	}

	let {
		editor,
		isHtmlMode = $bindable(false),
		formatPainterActive = false,
		commentsCount = 0,
		textColors = [],
		highlightColors = [],
		onCopyFormat,
		onCancelFormatPainter,
		onApplyTextColor,
		onApplyHighlightColor,
		onInsertCallout,
		onOpenLinkModal,
		onOpenImageModal,
		onOpenYoutubeModal,
		onOpenTableModal,
		onOpenInsertHtmlModal,
		onInsertFootnote,
		onTriggerComment,
		onOpenAiModal,
		onToggleHtmlMode,
		onPrettifyHtml,
		onCopyHtmlSource,
		onIsActive,
		onIsTableActive
	}: Props = $props();

	let showColorPicker = $state(false);
	let showHighlightPicker = $state(false);
	let showCalloutDropdown = $state(false);

	function isActive(nameOrAttrs: any, attrs?: any): boolean {
		if (onIsActive) return onIsActive(nameOrAttrs, attrs);
		if (!editor) return false;
		return editor.isActive(nameOrAttrs, attrs);
	}

	function isTableActive(): boolean {
		if (onIsTableActive) return onIsTableActive();
		if (!editor) return false;
		return editor.isActive('table');
	}
</script>

<svelte:window
	onclick={() => {
		showColorPicker = false;
		showHighlightPicker = false;
		showCalloutDropdown = false;
	}}
/>

<!-- Toolbar Formatting Ribbon -->
<div class="flex flex-wrap items-center gap-1 p-2 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 select-none">
	<!-- History: Undo / Redo / Format Painter -->
	<div class="flex items-center gap-0.5 pr-1 border-r border-slate-200 dark:border-slate-800">
		<button
			type="button"
			onclick={() => editor?.chain().focus().undo().run()}
			title="{i18n.t.annualReports?.undoTitle || 'Urungkan (Ctrl+Z)'}"
			class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-40"
			disabled={isHtmlMode || !editor}
		>
			<Undo class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().redo().run()}
			title="{i18n.t.annualReports?.redoTitle || 'Ulangi (Ctrl+Y)'}"
			class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-40"
			disabled={isHtmlMode || !editor}
		>
			<Redo class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => {
				if (formatPainterActive) {
					onCancelFormatPainter?.();
				} else {
					onCopyFormat?.(false);
				}
			}}
			ondblclick={() => onCopyFormat?.(true)}
			title={formatPainterActive
				? 'Kuas Format Aktif (Klik untuk matikan, atau tekan Esc)'
				: 'Kuas Format / Format Painter (Klik 1x untuk sekali pakai, Klik 2x untuk pakai berkali-kali) [Ctrl+Alt+C / Ctrl+Alt+V]'}
			class="p-1.5 rounded-lg transition-all cursor-pointer {formatPainterActive
				? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-400/40'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<PaintRoller class="w-4 h-4" />
		</button>
	</div>

	<!-- Headings & Paragraph -->
	<div class="flex items-center gap-0.5 pr-1 border-r border-slate-200 dark:border-slate-800">
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
			title="Heading 1"
			class="p-1.5 rounded-lg transition-colors cursor-pointer font-bold text-xs flex items-center gap-1 {isActive('heading', { level: 1 })
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<Heading1 class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
			title="Heading 2"
			class="p-1.5 rounded-lg transition-colors cursor-pointer font-bold text-xs flex items-center gap-1 {isActive('heading', { level: 2 })
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<Heading2 class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
			title="Heading 3"
			class="p-1.5 rounded-lg transition-colors cursor-pointer font-bold text-xs flex items-center gap-1 {isActive('heading', { level: 3 })
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<Heading3 class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().setParagraph().run()}
			title="Paragraf Biasa"
			class="px-2 py-1 rounded-lg transition-colors cursor-pointer font-semibold text-xs {isActive('paragraph')
				? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			¶
		</button>
	</div>

	<!-- Text Formatting: Bold, Italic, Underline, Strike -->
	<div class="flex items-center gap-0.5 pr-1 border-r border-slate-200 dark:border-slate-800">
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleBold().run()}
			title="{i18n.t.annualReports?.boldTitle || 'Tebal (Ctrl+B)'}"
			class="p-1.5 rounded-lg transition-colors cursor-pointer {isActive('bold')
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<Bold class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleItalic().run()}
			title="{i18n.t.annualReports?.italicTitle || 'Miring (Ctrl+I)'}"
			class="p-1.5 rounded-lg transition-colors cursor-pointer {isActive('italic')
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<Italic class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleUnderline().run()}
			title="{i18n.t.annualReports?.underlineTitle || 'Garis Bawah (Ctrl+U)'}"
			class="p-1.5 rounded-lg transition-colors cursor-pointer {isActive('underline')
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<UnderlineIcon class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleStrike().run()}
			title="Coret (Strikethrough)"
			class="p-1.5 rounded-lg transition-colors cursor-pointer {isActive('strike')
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<Strikethrough class="w-4 h-4" />
		</button>
	</div>

	<!-- Text Color & Highlight Popovers -->
	<div class="relative flex items-center gap-0.5 pr-1 border-r border-slate-200 dark:border-slate-800">
		<div class="relative color-picker-container">
			<button
				type="button"
				onclick={(e) => {
					e.stopPropagation();
					showColorPicker = !showColorPicker;
					showHighlightPicker = false;
					showCalloutDropdown = false;
				}}
				title="{i18n.t.annualReports?.textColorTitle || 'Warna Teks'}"
				class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer flex items-center gap-0.5"
				disabled={isHtmlMode || !editor}
			>
				<Palette class="w-4 h-4" />
				<ChevronDown class="w-2.5 h-2.5 opacity-60" />
			</button>
			{#if showColorPicker}
				<div class="popover-menu absolute left-0 top-full mt-1.5 p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-30 min-w-36 space-y-1 animate-in fade-in zoom-in-95 duration-100">
					<span class="text-[10px] font-semibold text-slate-400 block px-1 uppercase tracking-wider">{i18n.t.annualReports?.textColorTitle || 'Warna Teks'}</span>
					<div class="grid grid-cols-3 gap-1 pt-1">
						{#each textColors as col}
							<button
								type="button"
								onclick={() => {
									onApplyTextColor?.(col.value);
									showColorPicker = false;
								}}
								title={col.label}
								class="flex items-center justify-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:scale-105 transition-transform cursor-pointer"
							>
								{#if col.value}
									<span class="w-4 h-4 rounded-full" style="background-color: {col.value}"></span>
								{:else}
									<span class="text-[10px] font-bold text-slate-600 dark:text-slate-300">Rst</span>
								{/if}
							</button>
						{/each}
					</div>
				</div>
			{/if}
		</div>

		<!-- Highlight Picker -->
		<div class="relative highlight-picker-container">
			<button
				type="button"
				onclick={(e) => {
					e.stopPropagation();
					showHighlightPicker = !showHighlightPicker;
					showColorPicker = false;
					showCalloutDropdown = false;
				}}
				title="{i18n.t.annualReports?.highlightColorTitle || 'Warna Stabilo'}"
				class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer flex items-center gap-0.5"
				disabled={isHtmlMode || !editor}
			>
				<Highlighter class="w-4 h-4" />
				<ChevronDown class="w-2.5 h-2.5 opacity-60" />
			</button>
			{#if showHighlightPicker}
				<div class="popover-menu absolute left-0 top-full mt-1.5 p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-30 min-w-36 space-y-1 animate-in fade-in zoom-in-95 duration-100">
					<span class="text-[10px] font-semibold text-slate-400 block px-1 uppercase tracking-wider">{i18n.t.annualReports?.highlightColorTitle || 'Stabilo'}</span>
					<div class="grid grid-cols-3 gap-1 pt-1">
						{#each highlightColors as hl}
							<button
								type="button"
								onclick={() => {
									onApplyHighlightColor?.(hl.value);
									showHighlightPicker = false;
								}}
								title={hl.label}
								class="w-7 h-7 rounded-lg {hl.bgClass} border border-black/10 hover:scale-105 transition-transform cursor-pointer"
							></button>
						{/each}
					</div>
					<button
						type="button"
						onclick={() => {
							onApplyHighlightColor?.('');
							showHighlightPicker = false;
						}}
						class="w-full mt-1.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg text-center cursor-pointer"
					>
						{i18n.locale === 'id' ? 'Hapus Stabilo' : 'Remove Highlight'}
					</button>
				</div>
			{/if}
		</div>
	</div>

	<!-- Alignment: Left, Center, Right, Justify -->
	<div class="flex items-center gap-0.5 pr-1 border-r border-slate-200 dark:border-slate-800">
		<button
			type="button"
			onclick={() => editor?.chain().focus().setTextAlign('left').run()}
			title="{i18n.t.annualReports?.alignLeftTitle || 'Rata Kiri'}"
			class="p-1.5 rounded-lg transition-colors cursor-pointer {isActive({ textAlign: 'left' })
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<TextAlignStart class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().setTextAlign('center').run()}
			title="{i18n.t.annualReports?.alignCenterTitle || 'Rata Tengah'}"
			class="p-1.5 rounded-lg transition-colors cursor-pointer {isActive({ textAlign: 'center' })
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<TextAlignCenter class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().setTextAlign('right').run()}
			title="{i18n.t.annualReports?.alignRightTitle || 'Rata Kanan'}"
			class="p-1.5 rounded-lg transition-colors cursor-pointer {isActive({ textAlign: 'right' })
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<TextAlignEnd class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().setTextAlign('justify').run()}
			title="{i18n.t.annualReports?.alignJustifyTitle || 'Rata Kanan-Kiri / Justify'}"
			class="p-1.5 rounded-lg transition-colors cursor-pointer {isActive({ textAlign: 'justify' })
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<TextAlignJustify class="w-4 h-4" />
		</button>
	</div>

	<!-- Lists: Checklist, Bullet, Numbered -->
	<div class="flex items-center gap-0.5 pr-1 border-r border-slate-200 dark:border-slate-800">
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleTaskList().run()}
			title="{i18n.t.annualReports?.taskListTitle || 'Daftar Tugas / Checklist'}"
			class="p-1.5 rounded-lg transition-colors cursor-pointer {isActive('taskList')
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<ListTodo class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleBulletList().run()}
			title="{i18n.t.annualReports?.bulletListTitle || 'Daftar Berbutir'}"
			class="p-1.5 rounded-lg transition-colors cursor-pointer {isActive('bulletList')
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<List class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleOrderedList().run()}
			title="{i18n.t.annualReports?.orderedListTitle || 'Daftar Bernomor'}"
			class="p-1.5 rounded-lg transition-colors cursor-pointer {isActive('orderedList')
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<ListOrdered class="w-4 h-4" />
		</button>
	</div>

	<!-- Embeds & Inserts -->
	<div class="flex items-center gap-0.5 pr-1 border-r border-slate-200 dark:border-slate-800">
		<button
			type="button"
			onclick={onOpenLinkModal}
			title="{i18n.t.annualReports?.insertLinkTitle || 'Sisipkan Tautan'}"
			class="p-1.5 rounded-lg transition-colors cursor-pointer {isActive('link')
				? 'bg-indigo-600 text-white shadow-xs'
				: 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			disabled={isHtmlMode || !editor}
		>
			<LinkIcon class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={onOpenImageModal}
			title="{i18n.t.annualReports?.insertImageTitle || 'Sisipkan Gambar'}"
			class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
			disabled={isHtmlMode || !editor}
		>
			<ImageIcon class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={onOpenYoutubeModal}
			title="Sematkan Video YouTube"
			class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
			disabled={isHtmlMode || !editor}
		>
			<Video class="w-4 h-4 text-rose-500" />
		</button>
		<button
			type="button"
			onclick={onOpenTableModal}
			title="{i18n.t.annualReports?.insertTableTitle || 'Sisipkan Tabel'}"
			class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer {isTableActive()
				? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
				: ''}"
			disabled={isHtmlMode || !editor}
		>
			<TableIcon class="w-4 h-4" />
		</button>

		<!-- Callout Box Dropdown -->
		<div class="relative callout-dropdown-container">
			<button
				type="button"
				onclick={(e) => {
					e.stopPropagation();
					showCalloutDropdown = !showCalloutDropdown;
					showColorPicker = false;
					showHighlightPicker = false;
				}}
				title="Sisipkan Kotak Catatan / Callout"
				class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer flex items-center gap-0.5"
				disabled={isHtmlMode || !editor}
			>
				<Info class="w-4 h-4 text-blue-500" />
				<ChevronDown class="w-2.5 h-2.5 opacity-60" />
			</button>
			{#if showCalloutDropdown}
				<div class="popover-menu absolute left-0 top-full mt-1.5 p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-30 min-w-56 space-y-1 animate-in fade-in zoom-in-95 duration-100">
					<span class="text-[10px] font-semibold text-slate-400 block px-2 uppercase tracking-wider">Kotak Catatan (Callout)</span>
					<button
						type="button"
						onclick={() => { onInsertCallout?.('info'); showCalloutDropdown = false; }}
						class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 flex items-center gap-2 cursor-pointer transition-colors"
					>
						<span class="text-sm">ℹ️</span>
						<span>Informasi Penting (Biru)</span>
					</button>
					<button
						type="button"
						onclick={() => { onInsertCallout?.('success'); showCalloutDropdown = false; }}
						class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 flex items-center gap-2 cursor-pointer transition-colors"
					>
						<span class="text-sm">💡</span>
						<span>Tips & Panduan (Hijau)</span>
					</button>
					<button
						type="button"
						onclick={() => { onInsertCallout?.('warning'); showCalloutDropdown = false; }}
						class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 flex items-center gap-2 cursor-pointer transition-colors"
					>
						<span class="text-sm">⚠️</span>
						<span>Perhatian & Syarat (Kuning)</span>
					</button>
					<button
						type="button"
						onclick={() => { onInsertCallout?.('danger'); showCalloutDropdown = false; }}
						class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center gap-2 cursor-pointer transition-colors"
					>
						<span class="text-sm">🔴</span>
						<span>Batas Waktu / Wajib (Merah)</span>
					</button>
				</div>
			{/if}
		</div>

		<button
			type="button"
			onclick={onOpenInsertHtmlModal}
			title="Sisipkan Potongan Kode HTML"
			class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
			disabled={isHtmlMode || !editor}
		>
			<CodeXml class="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().setHorizontalRule().run()}
			title="Garis Pembatas Horizontal"
			class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
			disabled={isHtmlMode || !editor}
		>
			<Minus class="w-4 h-4" />
		</button>
		<button
			type="button"
			onclick={onInsertFootnote}
			title="{i18n.t.annualReports?.footnoteTitle || 'Sisipkan Catatan Kaki'}"
			class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer flex items-center gap-0.5"
			disabled={isHtmlMode || !editor}
		>
			<BookOpen class="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
			<span class="text-[9px] font-bold font-mono text-indigo-600 dark:text-indigo-400">FN</span>
		</button>
		<button
			type="button"
			onclick={onTriggerComment}
			title="{i18n.t.annualReports?.commentCollabTitle || 'Beri Catatan & Komentar'}"
			class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer relative"
			disabled={isHtmlMode || !editor}
		>
			<MessageSquare class="w-4 h-4 text-amber-500" />
			{#if commentsCount > 0}
				<span class="absolute -top-1 -right-1 px-1 py-0.2 rounded-full text-[9px] font-bold bg-amber-500 text-white leading-none">
					{commentsCount}
				</span>
			{/if}
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
			title="{i18n.t.annualReports?.clearFormatTitle || 'Hapus Semua Format'}"
			class="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
			disabled={isHtmlMode || !editor}
		>
			<Eraser class="w-4 h-4" />
		</button>
	</div>

	<!-- AI Assistant Quick Trigger -->
	<div class="flex items-center gap-0.5 pr-1 border-r border-slate-200 dark:border-slate-800">
		<button
			type="button"
			onclick={onOpenAiModal}
			title="AI Writing Assistant"
			class="px-2 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 transition-colors cursor-pointer shadow-xs"
			disabled={isHtmlMode || !editor}
		>
			<Bot class="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
			<span class="text-[11px] font-bold">AI Assistant</span>
		</button>
	</div>

	<!-- Mode Toggle (HTML Source) -->
	<div class="ml-auto flex items-center">
		<button
			type="button"
			onclick={onToggleHtmlMode}
			title={isHtmlMode ? 'Kembali ke Tampilan Visual' : 'Lihat Kode HTML Mentah'}
			class="px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer {isHtmlMode
				? 'bg-indigo-600 text-white'
				: 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'}"
		>
			<CodeXml class="w-3.5 h-3.5" />
			<span>{isHtmlMode ? 'Visual Editor' : 'HTML Code'}</span>
		</button>
	</div>
</div>

<!-- Contextual Table Sub-Bar (Appears when cursor is inside a table) -->
{#if isTableActive() && !isHtmlMode}
	<div class="flex flex-wrap items-center gap-1.5 px-3 py-1.5 bg-indigo-50/80 dark:bg-indigo-950/40 border-b border-indigo-100 dark:border-indigo-900/50 text-xs text-indigo-900 dark:text-indigo-200 select-none">
		<span class="font-bold flex items-center gap-1 mr-1 text-[11px] uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
			<TableProperties class="w-3.5 h-3.5" />
			Tabel:
		</span>
		<button
			type="button"
			onclick={() => editor?.chain().focus().addRowBefore().run()}
			class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors cursor-pointer"
		>
			+ Baris Atas
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().addRowAfter().run()}
			class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors cursor-pointer"
		>
			+ Baris Bawah
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().deleteRow().run()}
			class="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-900 hover:bg-rose-100 transition-colors cursor-pointer"
		>
			Hapus Baris
		</button>
		<span class="text-slate-300 dark:text-slate-700">|</span>
		<button
			type="button"
			onclick={() => editor?.chain().focus().addColumnBefore().run()}
			class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors cursor-pointer"
		>
			+ Kolom Kiri
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().addColumnAfter().run()}
			class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors cursor-pointer"
		>
			+ Kolom Kanan
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().deleteColumn().run()}
			class="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-900 hover:bg-rose-100 transition-colors cursor-pointer"
		>
			Hapus Kolom
		</button>
		<span class="text-slate-300 dark:text-slate-700">|</span>
		<button
			type="button"
			onclick={() => editor?.chain().focus().mergeOrSplit().run()}
			title="Gabung atau pecah sel"
			class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors flex items-center gap-1 cursor-pointer"
		>
			<TableCellsMerge class="w-3 h-3" />
			Gabung/Pecah Sel
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleHeaderRow().run()}
			class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors cursor-pointer"
		>
			Header Baris
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().deleteTable().run()}
			class="px-2 py-0.5 rounded-md bg-rose-600 text-white hover:bg-rose-500 font-semibold transition-colors ml-auto flex items-center gap-1 cursor-pointer"
		>
			<Trash class="w-3 h-3" />
			Hapus Tabel
		</button>
	</div>
{/if}

<!-- HTML Source Sub-Bar (Active in HTML mode) -->
{#if isHtmlMode}
	<div class="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-slate-900 border-b border-slate-800 text-xs text-slate-300 select-none">
		<div class="flex items-center gap-2">
			<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 font-mono text-[11px] font-semibold border border-emerald-500/20">
				<CodeXml class="w-3.5 h-3.5" />
				HTML Source Mode
			</span>
			<span class="text-slate-400 text-xs hidden md:inline">
				{i18n.locale === 'id' ? 'Sunting kode HTML mentah langsung. Format terhubung otomatis ke formulir.' : 'Edit raw HTML source code directly.'}
			</span>
		</div>
		<div class="flex items-center gap-1.5 ml-auto">
			<button
				type="button"
				onclick={onPrettifyHtml}
				title="Rapikan format indentasi kode HTML"
				class="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
			>
				<FolderSync class="w-3.5 h-3.5 text-indigo-400" />
				<span>{i18n.locale === 'id' ? 'Rapikan Format' : 'Prettify HTML'}</span>
			</button>
			<button
				type="button"
				onclick={onCopyHtmlSource}
				title="Salin seluruh kode HTML ke clipboard"
				class="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
			>
				<Copy class="w-3.5 h-3.5 text-emerald-400" />
				<span>{i18n.locale === 'id' ? 'Salin Kode' : 'Copy HTML'}</span>
			</button>
		</div>
	</div>
{/if}

