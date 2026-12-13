<script lang="ts">
	import {
		Undo, Redo, PaintRoller, SlidersHorizontal, ChevronDown, Bold, Italic,
		Underline as UnderlineIcon, Highlighter, Link as LinkIcon, Image as ImageIcon,
		Table as TableIcon, AlignLeft as TextAlignStart, AlignCenter as TextAlignCenter,
		AlignRight as TextAlignEnd, AlignJustify as TextAlignJustify,
		ListTodo, List, ListOrdered, BookOpen, MessageSquare, Eraser, Bot
	} from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		editor: any;
		isHtmlMode?: boolean;
		formatPainterActive?: boolean;
		paperSizeConfig?: any;
		currentOrientation?: 'portrait' | 'landscape';
		currentZoom?: string;
		currentFontFamily?: string;
		currentFontSize?: number;
		commentsCount?: number;
		textColors?: Array<{ label: string; value: string }>;
		highlightColors?: Array<{ label: string; value: string; bgClass: string }>;
		onOpenPageSetup?: () => void;
		onCopyFormat?: (persistent: boolean) => void;
		onCancelFormatPainter?: () => void;
		onSetZoom?: (zoom: string) => void;
		onApplyFontSize?: (size: number) => void;
		onStepFontSize?: (delta: number) => void;
		onApplyFontFamily?: (family: string) => void;
		onApplyTextColor?: (color: string) => void;
		onApplyHighlightColor?: (color: string) => void;
		onOpenLinkModal?: () => void;
		onOpenImageModal?: () => void;
		onOpenTableModal?: () => void;
		onInsertFootnote?: () => void;
		onTriggerComment?: () => void;
		onOpenAiModal?: () => void;
		onGetCurrentHeadingLabel?: () => string;
		onIsActive?: (nameOrAttrs: any, attrs?: any) => boolean;
		onIsTableActive?: () => boolean;
	}

	let {
		editor,
		isHtmlMode = false,
		formatPainterActive = false,
		paperSizeConfig = { name: 'A4', widthMm: 210, heightMm: 297 },
		currentOrientation = 'portrait',
		currentZoom = $bindable('100%'),
		currentFontFamily = 'Arial',
		currentFontSize = 11,
		commentsCount = 0,
		textColors = [],
		highlightColors = [],
		onOpenPageSetup,
		onCopyFormat,
		onCancelFormatPainter,
		onSetZoom,
		onApplyFontSize,
		onStepFontSize,
		onApplyFontFamily,
		onApplyTextColor,
		onApplyHighlightColor,
		onOpenLinkModal,
		onOpenImageModal,
		onOpenTableModal,
		onInsertFootnote,
		onTriggerComment,
		onOpenAiModal,
		onGetCurrentHeadingLabel,
		onIsActive,
		onIsTableActive
	}: Props = $props();

	let showZoomDropdown = $state(false);
	let showStyleDropdown = $state(false);
	let showFontDropdown = $state(false);
	let showColorPicker = $state(false);
	let showHighlightPicker = $state(false);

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

	function getCurrentHeadingLabel(): string {
		if (onGetCurrentHeadingLabel) return onGetCurrentHeadingLabel();
		if (!editor) return i18n.t.annualReports?.normalText || 'Teks normal';
		if (editor.isActive('heading', { level: 1 })) return i18n.t.annualReports?.heading1 || 'Judul 1';
		if (editor.isActive('heading', { level: 2 })) return i18n.t.annualReports?.heading2 || 'Judul 2';
		if (editor.isActive('heading', { level: 3 })) return i18n.t.annualReports?.heading3 || 'Judul 3';
		return i18n.t.annualReports?.normalText || 'Teks normal';
	}
</script>

<svelte:window
	onclick={() => {
		showZoomDropdown = false;
		showStyleDropdown = false;
		showFontDropdown = false;
		showColorPicker = false;
		showHighlightPicker = false;
	}}
/>

<!-- Signature Floating Pill Toolbar -->
<div class="flex items-center gap-0.5 px-3 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full shadow-xs text-slate-700 dark:text-slate-200 select-none relative overflow-visible">
	<!-- Undo / Redo -->
	<button
		type="button"
		onclick={() => editor?.chain().focus().undo().run()}
		title="{i18n.t.annualReports?.undoTitle || 'Urungkan (Ctrl+Z)'}"
		class="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
		disabled={isHtmlMode || !editor}
	>
		<Undo class="w-3.5 h-3.5" />
	</button>
	<button
		type="button"
		onclick={() => editor?.chain().focus().redo().run()}
		title="{i18n.t.annualReports?.redoTitle || 'Ulangi (Ctrl+Y)'}"
		class="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
		disabled={isHtmlMode || !editor}
	>
		<Redo class="w-3.5 h-3.5" />
	</button>

	<!-- Kuas Format / Format Painter -->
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
		class="p-1 rounded-full transition-all cursor-pointer {formatPainterActive
			? 'bg-blue-600 text-white shadow-xs ring-2 ring-blue-400/40'
			: 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white'}"
		disabled={isHtmlMode || !editor}
	>
		<PaintRoller class="w-3.5 h-3.5" />
	</button>

	{#if onOpenPageSetup}
		<div class="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>
		<!-- Tata Letak Halaman (Page Setup Quick Trigger) -->
		<button
			type="button"
			onclick={onOpenPageSetup}
			title="{i18n.t.annualReports?.pageSetupFull || 'Penataan Halaman'}"
			class="px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors flex items-center gap-1 text-xs font-medium cursor-pointer"
		>
			<SlidersHorizontal class="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
			<span class="hidden md:inline font-sans font-semibold">{paperSizeConfig.name}</span>
			<span class="text-[10px] font-mono opacity-70">({currentOrientation === 'landscape' ? (i18n.t.annualReports?.landscape || 'Lanskap') : (i18n.t.annualReports?.portrait || 'Potret')})</span>
		</button>
	{/if}

	<div class="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

	<!-- Zoom Dropdown -->
	<div class="relative zoom-dropdown-container">
		<button
			type="button"
			onclick={(e) => {
				e.stopPropagation();
				showZoomDropdown = !showZoomDropdown;
				showStyleDropdown = false;
				showFontDropdown = false;
				showColorPicker = false;
				showHighlightPicker = false;
			}}
			class="px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer text-xs font-medium flex items-center gap-1 {showZoomDropdown ? 'bg-slate-200/80 dark:bg-slate-700 font-semibold text-slate-900 dark:text-white' : ''}"
			title="{i18n.t.annualReports?.zoomCanvasTitle || 'Perbesaran Kanvas'}"
		>
			<span>{currentZoom}</span>
			<ChevronDown class="w-2.5 h-2.5 opacity-60" />
		</button>

		{#if showZoomDropdown}
			<div class="popover-menu absolute left-0 top-full mt-1.5 p-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 min-w-24 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
				{#each ['50%', '75%', '90%', '100%', '125%', '150%'] as zm}
					<button
						type="button"
						onclick={() => {
							currentZoom = zm;
							onSetZoom?.(zm);
							showZoomDropdown = false;
						}}
						class="w-full text-left px-2.5 py-1 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-700/60 {currentZoom === zm ? 'text-blue-600 dark:text-blue-400 font-semibold bg-blue-50/50 dark:bg-blue-950/40' : 'text-slate-700 dark:text-slate-300'}"
					>
						{zm}
					</button>
				{/each}
			</div>
		{/if}
	</div>

	<div class="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

	<!-- Text Style Dropdown ("Teks normal") -->
	<div class="relative style-dropdown-container">
		<button
			type="button"
			onclick={(e) => {
				e.stopPropagation();
				showStyleDropdown = !showStyleDropdown;
				showZoomDropdown = false;
				showFontDropdown = false;
				showColorPicker = false;
				showHighlightPicker = false;
			}}
			class="px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer text-xs font-medium flex items-center gap-1 min-w-24 justify-between {showStyleDropdown ? 'bg-slate-200/80 dark:bg-slate-700 font-semibold text-slate-900 dark:text-white' : ''}"
			title="{i18n.t.annualReports?.textStyleTitle || 'Gaya Teks'}"
		>
			<span class="truncate">{getCurrentHeadingLabel()}</span>
			<ChevronDown class="w-2.5 h-2.5 opacity-60 shrink-0" />
		</button>

		{#if showStyleDropdown}
			<div class="popover-menu absolute left-0 top-full mt-1.5 p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 min-w-44 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
				<button
					type="button"
					onclick={() => {
						editor?.chain().focus().setParagraph().run();
						onApplyFontSize?.(11);
						showStyleDropdown = false;
					}}
					class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-normal hover:bg-slate-100 dark:hover:bg-slate-700/60 {isActive('paragraph') ? 'text-blue-600 dark:text-blue-400 font-semibold bg-blue-50/50 dark:bg-blue-950/40' : 'text-slate-700 dark:text-slate-300'}"
				>
					{i18n.t.annualReports?.normalText || 'Teks normal'} (11pt)
				</button>
				<button
					type="button"
					onclick={() => {
						editor?.chain().focus().toggleHeading({ level: 1 }).run();
						onApplyFontSize?.(24);
						showStyleDropdown = false;
					}}
					class="w-full text-left px-2.5 py-1.5 rounded-lg text-base font-bold hover:bg-slate-100 dark:hover:bg-slate-700/60 {isActive('heading', { level: 1 }) ? 'text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/40' : 'text-slate-700 dark:text-slate-300'}"
				>
					{i18n.t.annualReports?.heading1 || 'Judul 1'} (24pt)
				</button>
				<button
					type="button"
					onclick={() => {
						editor?.chain().focus().toggleHeading({ level: 2 }).run();
						onApplyFontSize?.(18);
						showStyleDropdown = false;
					}}
					class="w-full text-left px-2.5 py-1.5 rounded-lg text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-700/60 {isActive('heading', { level: 2 }) ? 'text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/40' : 'text-slate-700 dark:text-slate-300'}"
				>
					{i18n.t.annualReports?.heading2 || 'Judul 2'} (18pt)
				</button>
				<button
					type="button"
					onclick={() => {
						editor?.chain().focus().toggleHeading({ level: 3 }).run();
						onApplyFontSize?.(14);
						showStyleDropdown = false;
					}}
					class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700/60 {isActive('heading', { level: 3 }) ? 'text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/40' : 'text-slate-700 dark:text-slate-300'}"
				>
					{i18n.t.annualReports?.heading3 || 'Judul 3'} (14pt)
				</button>
			</div>
		{/if}
	</div>

	<div class="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

	<!-- Font Family Dropdown ("Arial") -->
	<div class="relative font-dropdown-container">
		<button
			type="button"
			onclick={(e) => {
				e.stopPropagation();
				showFontDropdown = !showFontDropdown;
				showZoomDropdown = false;
				showStyleDropdown = false;
				showColorPicker = false;
				showHighlightPicker = false;
			}}
			class="px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer text-xs font-medium flex items-center gap-1 min-w-20 justify-between {showFontDropdown ? 'bg-slate-200/80 dark:bg-slate-700 font-semibold text-slate-900 dark:text-white' : ''}"
			title="{i18n.t.annualReports?.fontFamilyTitle || 'Jenis Huruf'}"
		>
			<span class="truncate">{currentFontFamily}</span>
			<ChevronDown class="w-2.5 h-2.5 opacity-60 shrink-0" />
		</button>

		{#if showFontDropdown}
			<div class="popover-menu absolute left-0 top-full mt-1.5 p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 min-w-40 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
				{#each ['Arial', 'Times New Roman', 'Georgia', 'Merriweather', 'Courier New'] as fn}
					<button
						type="button"
						onclick={() => {
							onApplyFontFamily?.(fn);
							showFontDropdown = false;
						}}
						class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-700/60 {currentFontFamily === fn ? 'text-blue-600 dark:text-blue-400 font-semibold bg-blue-50/50 dark:bg-blue-950/40' : 'text-slate-700 dark:text-slate-300'}"
						style="font-family: {fn};"
					>
						{fn}
					</button>
				{/each}
			</div>
		{/if}
	</div>

	<div class="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

	<!-- Font Size Stepper [-] 11 [+] -->
	<div class="flex items-center gap-0.5 px-0.5">
		<button
			type="button"
			onclick={() => onStepFontSize?.(-1)}
			class="w-5 h-5 flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white text-xs font-bold cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
			title="{i18n.t.annualReports?.fontSizeDecrease || 'Perkecil Ukuran Huruf (Ctrl+Shift+,)'}"
			disabled={isHtmlMode || !editor}
		>
			-
		</button>
		<input
			type="number"
			value={currentFontSize}
			onchange={(e) => {
				const val = parseInt((e.target as HTMLInputElement).value, 10);
				if (!isNaN(val)) onApplyFontSize?.(val);
			}}
			class="w-7 h-5 text-center text-xs font-mono font-semibold rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
			title="{i18n.t.annualReports?.fontSizeUnit || 'Ukuran Huruf (pt)'}"
			disabled={isHtmlMode || !editor}
		/>
		<button
			type="button"
			onclick={() => onStepFontSize?.(1)}
			class="w-5 h-5 flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white text-xs font-bold cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
			title="{i18n.t.annualReports?.fontSizeIncrease || 'Perbesar Ukuran Huruf (Ctrl+Shift+.)'}"
			disabled={isHtmlMode || !editor}
		>
			+
		</button>
	</div>

	<div class="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

	<!-- Inlines: B, I, U, A (Color), Highlighter -->
	<button
		type="button"
		onclick={() => editor?.chain().focus().toggleBold().run()}
		title="{i18n.t.annualReports?.boldTitle || 'Tebal (Ctrl+B)'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isActive('bold') ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 font-bold' : ''}"
		disabled={isHtmlMode || !editor}
	>
		<Bold class="w-3.5 h-3.5" />
	</button>
	<button
		type="button"
		onclick={() => editor?.chain().focus().toggleItalic().run()}
		title="{i18n.t.annualReports?.italicTitle || 'Miring (Ctrl+I)'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isActive('italic') ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 font-semibold' : ''}"
		disabled={isHtmlMode || !editor}
	>
		<Italic class="w-3.5 h-3.5" />
	</button>
	<button
		type="button"
		onclick={() => editor?.chain().focus().toggleUnderline().run()}
		title="{i18n.t.annualReports?.underlineTitle || 'Garis Bawah (Ctrl+U)'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isActive('underline') ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 font-semibold' : ''}"
		disabled={isHtmlMode || !editor}
	>
		<UnderlineIcon class="w-3.5 h-3.5" />
	</button>

	<!-- Color Picker -->
	<div class="relative color-picker-container">
		<button
			type="button"
			onclick={(e) => {
				e.stopPropagation();
				showColorPicker = !showColorPicker;
				showHighlightPicker = false;
				showStyleDropdown = false;
				showFontDropdown = false;
				showZoomDropdown = false;
			}}
			title="{i18n.t.annualReports?.textColorTitle || 'Warna Teks'}"
			class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors flex flex-col items-center justify-center cursor-pointer disabled:opacity-30 disabled:pointer-events-none {showColorPicker ? 'bg-slate-200/80 dark:bg-slate-700 text-slate-900 dark:text-white' : ''}"
			disabled={isHtmlMode || !editor}
		>
			<span class="text-xs font-bold leading-none font-serif">A</span>
			<span class="w-3 h-0.5 bg-blue-600 rounded-full mt-0.5"></span>
		</button>
		{#if showColorPicker}
			<div class="popover-menu absolute left-0 top-full mt-1.5 p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 min-w-36 space-y-1 animate-in fade-in zoom-in-95 duration-100">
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

	<!-- Highlighter -->
	<div class="relative highlight-picker-container">
		<button
			type="button"
			onclick={(e) => {
				e.stopPropagation();
				showHighlightPicker = !showHighlightPicker;
				showColorPicker = false;
				showStyleDropdown = false;
				showFontDropdown = false;
				showZoomDropdown = false;
			}}
			title="{i18n.t.annualReports?.highlightColorTitle || 'Warna Stabilo'}"
			class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors flex flex-col items-center justify-center cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isActive('highlight') || showHighlightPicker ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 font-semibold' : ''}"
			disabled={isHtmlMode || !editor}
		>
			<Highlighter class="w-3.5 h-3.5" />
			<span class="w-3 h-0.5 bg-amber-400 rounded-full mt-0.5"></span>
		</button>
		{#if showHighlightPicker}
			<div class="popover-menu absolute left-0 top-full mt-1.5 p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 min-w-36 space-y-1 animate-in fade-in zoom-in-95 duration-100">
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

	<div class="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

	<!-- Insert: Link, Image, Table -->
	<button
		type="button"
		onclick={onOpenLinkModal}
		title="{i18n.t.annualReports?.insertLinkTitle || 'Sisipkan Tautan (Ctrl+K)'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isActive('link') ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 font-semibold' : ''}"
		disabled={isHtmlMode || !editor}
	>
		<LinkIcon class="w-3.5 h-3.5" />
	</button>
	<button
		type="button"
		onclick={onOpenImageModal}
		title="{i18n.t.annualReports?.insertImageTitle || 'Sisipkan Gambar'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
		disabled={isHtmlMode || !editor}
	>
		<ImageIcon class="w-3.5 h-3.5" />
	</button>
	<button
		type="button"
		onclick={onOpenTableModal}
		title="{i18n.t.annualReports?.insertTableTitle || 'Sisipkan Tabel'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isTableActive() ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 font-semibold' : ''}"
		disabled={isHtmlMode || !editor}
	>
		<TableIcon class="w-3.5 h-3.5" />
	</button>

	<div class="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

	<!-- Alignment: Left, Center, Right, Justify -->
	<button
		type="button"
		onclick={() => editor?.chain().focus().setTextAlign('left').run()}
		title="{i18n.t.annualReports?.alignLeftTitle || 'Rata Kiri (Ctrl+Shift+L)'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isActive({ textAlign: 'left' }) ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 font-semibold' : ''}"
		disabled={isHtmlMode || !editor}
	>
		<TextAlignStart class="w-3.5 h-3.5" />
	</button>
	<button
		type="button"
		onclick={() => editor?.chain().focus().setTextAlign('center').run()}
		title="{i18n.t.annualReports?.alignCenterTitle || 'Rata Tengah (Ctrl+Shift+E)'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isActive({ textAlign: 'center' }) ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 font-semibold' : ''}"
		disabled={isHtmlMode || !editor}
	>
		<TextAlignCenter class="w-3.5 h-3.5" />
	</button>
	<button
		type="button"
		onclick={() => editor?.chain().focus().setTextAlign('right').run()}
		title="{i18n.t.annualReports?.alignRightTitle || 'Rata Kanan (Ctrl+Shift+R)'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isActive({ textAlign: 'right' }) ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 font-semibold' : ''}"
		disabled={isHtmlMode || !editor}
	>
		<TextAlignEnd class="w-3.5 h-3.5" />
	</button>
	<button
		type="button"
		onclick={() => editor?.chain().focus().setTextAlign('justify').run()}
		title="{i18n.t.annualReports?.alignJustifyTitle || 'Rata Kanan-Kiri / Justify (Ctrl+Shift+J)'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isActive({ textAlign: 'justify' }) ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 font-semibold' : ''}"
		disabled={isHtmlMode || !editor}
	>
		<TextAlignJustify class="w-3.5 h-3.5" />
	</button>

	<div class="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

	<!-- Lists: Checklist, Bullet, Numbered -->
	<button
		type="button"
		onclick={() => editor?.chain().focus().toggleTaskList().run()}
		title="{i18n.t.annualReports?.taskListTitle || 'Daftar Tugas / Checklist'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isActive('taskList') ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 font-semibold' : ''}"
		disabled={isHtmlMode || !editor}
	>
		<ListTodo class="w-3.5 h-3.5" />
	</button>
	<button
		type="button"
		onclick={() => editor?.chain().focus().toggleBulletList().run()}
		title="{i18n.t.annualReports?.bulletListTitle || 'Daftar Berbutir (Bullet List)'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isActive('bulletList') ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 font-semibold' : ''}"
		disabled={isHtmlMode || !editor}
	>
		<List class="w-3.5 h-3.5" />
	</button>
	<button
		type="button"
		onclick={() => editor?.chain().focus().toggleOrderedList().run()}
		title="{i18n.t.annualReports?.orderedListTitle || 'Daftar Bernomor (Numbered List)'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none {isActive('orderedList') ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 font-semibold' : ''}"
		disabled={isHtmlMode || !editor}
	>
		<ListOrdered class="w-3.5 h-3.5" />
	</button>

	<!-- Footnote & Comment Buttons -->
	<button
		type="button"
		onclick={onInsertFootnote}
		title="{i18n.t.annualReports?.footnoteTitle || 'Sisipkan Catatan Kaki (Footnote)'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-0.5 text-indigo-600 dark:text-indigo-400 font-bold cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
		disabled={isHtmlMode || !editor}
	>
		<BookOpen class="w-3.5 h-3.5" />
		<span class="text-[9px] font-mono leading-none">FN</span>
	</button>
	<button
		type="button"
		onclick={onTriggerComment}
		title="{i18n.t.annualReports?.commentCollabTitle || 'Beri Catatan & Komentar (Ctrl+Alt+M)'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative text-amber-600 dark:text-amber-400 cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
		disabled={isHtmlMode || !editor}
	>
		<MessageSquare class="w-3.5 h-3.5" />
		{#if commentsCount > 0}
			<span class="absolute -top-1 -right-1 px-1 py-0.2 rounded-full text-[8px] font-bold bg-amber-500 text-white leading-none">
				{commentsCount}
			</span>
		{/if}
	</button>

	<!-- Clear formatting -->
	<button
		type="button"
		onclick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
		title="{i18n.t.annualReports?.clearFormatTitle || 'Hapus Pemformatan'}"
		class="p-1 px-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
		disabled={isHtmlMode || !editor}
	>
		<Eraser class="w-3.5 h-3.5" />
	</button>

	<!-- AI Assistant Quick Trigger -->
	<button
		type="button"
		onclick={onOpenAiModal}
		title="{i18n.t.annualReports?.aiAssistTitle || 'AI Writing Assistant'}"
		class="ml-auto px-2 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 bg-blue-600 hover:bg-blue-500 text-white transition-colors shadow-2xs cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
		disabled={isHtmlMode || !editor}
	>
		<Bot class="w-3 h-3" />
		<span>AI Assist</span>
	</button>
</div>

