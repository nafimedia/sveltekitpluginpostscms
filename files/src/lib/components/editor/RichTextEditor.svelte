<script lang="ts">
	import './editor.css';
	import EditorLinkModal from './modals/EditorLinkModal.svelte';
	import EditorImageModal from './modals/EditorImageModal.svelte';
	import EditorYoutubeModal from './modals/EditorYoutubeModal.svelte';
	import EditorTableModal from './modals/EditorTableModal.svelte';
	import EditorAiModal from './modals/EditorAiModal.svelte';
	import EditorInsertHtmlModal from './modals/EditorInsertHtmlModal.svelte';
	import EditorImageFloatingBar from './EditorImageFloatingBar.svelte';
	import EditorDocumentToolbar from './EditorDocumentToolbar.svelte';
	import EditorStandardToolbar from './EditorStandardToolbar.svelte';

	import { onMount, onDestroy, tick, untrack, type Snippet } from 'svelte';
	import { Editor, Node, Extension, Mark, mergeAttributes } from '@tiptap/core';
	import { Plugin, PluginKey } from '@tiptap/pm/state';
	import { Decoration, DecorationSet } from '@tiptap/pm/view';
	import StarterKit from '@tiptap/starter-kit';
	import Link from '@tiptap/extension-link';
	import Image from '@tiptap/extension-image';
	import { TableKit } from '@tiptap/extension-table';
	import Youtube from '@tiptap/extension-youtube';
	import TextAlign from '@tiptap/extension-text-align';
	import Underline from '@tiptap/extension-underline';
	import Highlight from '@tiptap/extension-highlight';
	import { TextStyle, FontFamily, FontSize } from '@tiptap/extension-text-style';
	import Color from '@tiptap/extension-color';
	import Placeholder from '@tiptap/extension-placeholder';
	import TaskList from '@tiptap/extension-task-list';
	import TaskItem from '@tiptap/extension-task-item';

	import { i18n } from '$lib/stores/i18n.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import {
		Undo,
		Redo,
		Printer,
		SlidersHorizontal,
		PaintRoller,
		Search,
		Heading1,
		Heading2,
		Heading3,
		Bold,
		Italic,
		Underline as UnderlineIcon,
		Strikethrough,
		Highlighter,
		Palette,
		List,
		ListOrdered,
		ListTodo,
		Quote,
		Code,
		TextAlignStart,
		TextAlignCenter,
		TextAlignEnd,
		TextAlignJustify,
		Table as TableIcon,
		TableProperties,
		TableCellsMerge,
		TableCellsSplit,
		Link as LinkIcon,
		Image as ImageIcon,
		Video,
		Minus,
		Eraser,
		CodeXml,
		Check,
		Copy,
		X,
		FolderSync,
		Trash,
		Plus,
		ChevronDown,
		Info,
		Lightbulb,
		TriangleAlert,
		CircleAlert,
		LoaderCircle,
		Bot,
		Wand2,
		KeyRound,
		ExternalLink,
		BookOpen,
		MessageSquare
	} from '@lucide/svelte';
	import MediaPickerModal from '$lib/components/media/MediaPickerModal.svelte';

	interface Props {
		value?: string;
		name?: string;
		placeholder?: string;
		disabled?: boolean;
		minHeight?: string;
		variant?: 'default' | 'document';
		headerSnippet?: Snippet;
		footerSnippet?: Snippet;
		outlineSnippet?: Snippet;
		subCanvasSnippet?: Snippet;
		pageCount?: number;
		layoutSettings?: any;
		baseSectionIndex?: number;
		defaultFooterLeft?: string;
		onOpenPageSetup?: () => void;
		onAddComment?: (quotedText: string) => void;
		commentsCount?: number;
	}

	let {
		value = $bindable(''),
		name = 'content',
		placeholder = 'Tulis isi konten halaman lengkap di sini...',
		disabled = false,
		minHeight = '420px',
		variant = 'default',
		headerSnippet,
		footerSnippet,
		outlineSnippet,
		subCanvasSnippet,
		pageCount = $bindable(1),
		layoutSettings = null,
		baseSectionIndex = 0,
		defaultFooterLeft = '',
		onOpenPageSetup,
		onAddComment,
		commentsCount = 0
	}: Props = $props();

	// Physical Paper Dimensions & Layout Settings
	const paperDimensions: Record<string, { width: number; height: number; name: string }> = {
		a4: { width: 210, height: 297, name: 'A4' },
		letter: { width: 215.9, height: 279.4, name: 'Letter' },
		folio: { width: 215, height: 330, name: 'Folio / F4' },
		legal: { width: 215.9, height: 355.6, name: 'Legal' },
		a3: { width: 297, height: 420, name: 'A3' }
	};

	const currentPaperSize = $derived((layoutSettings?.paperSize as string) || 'a4');
	const currentOrientation = $derived((layoutSettings?.orientation as 'portrait' | 'landscape') || 'portrait');
	const currentMargins = $derived({
		top: typeof layoutSettings?.margins?.top === 'number' ? layoutSettings.margins.top : 2.54,
		bottom: typeof layoutSettings?.margins?.bottom === 'number' ? layoutSettings.margins.bottom : 2.54,
		left: typeof layoutSettings?.margins?.left === 'number' ? layoutSettings.margins.left : 2.54,
		right: typeof layoutSettings?.margins?.right === 'number' ? layoutSettings.margins.right : 2.54
	});
	const currentPageColor = $derived((layoutSettings?.pageColor as string) || '#ffffff');

	const paperSizeConfig = $derived(paperDimensions[currentPaperSize] || paperDimensions.a4);
	const paperWidthMm = $derived(
		currentOrientation === 'landscape' ? paperSizeConfig.height : paperSizeConfig.width
	);
	const paperHeightMm = $derived(
		currentOrientation === 'landscape' ? paperSizeConfig.width : paperSizeConfig.height
	);
	// 96 DPI: 1 inch = 25.4 mm => ~3.7795 px/mm
	const paperWidthPx = $derived(Math.round(paperWidthMm * 3.7795));
	const paperHeightPx = $derived(Math.round(paperHeightMm * 3.7795));

	let editorEl: HTMLDivElement | null = $state(null);
	let editor: Editor | null = $state.raw(null);
	let isHtmlMode = $state(false);
	let rawHtml = $state('');
	let editorTick = $state(0);
	let lastSyncedValue = value || '';

	// Modals & Popovers
	let showInsertHtmlModal = $state(false);
	let insertHtmlSnippet = $state('');
	let showLinkModal = $state(false);
	let linkUrl = $state('');
	let linkText = $state('');
	let linkOpenNewTab = $state(true);

	let showImageModal = $state(false);
	let imageUrl = $state('');
	let imageAlt = $state('');
	let isMediaPickerOpen = $state(false);

	let showYoutubeModal = $state(false);
	let youtubeUrl = $state('');

	let showTableModal = $state(false);
	let tableRows = $state(3);
	let tableCols = $state(3);

	let showColorPicker = $state(false);
	let showHighlightPicker = $state(false);
	let showCalloutDropdown = $state(false);
	let isUploadingImage = $state(false);

	// Document UI states
	let showStyleDropdown = $state(false);
	let showFontDropdown = $state(false);
	let showZoomDropdown = $state(false);
	let currentFontSize = $state(11);
	let currentFontFamily = $state('Arial');
	let currentZoom = $state('100%');

	// AI Assistant States
	let showAiModal = $state(false);
	let aiPrompt = $state('');
	let isAiLoading = $state(false);
	let aiResultText = $state('');
	let aiSelectedAction = $state<'generate' | 'fix' | 'summarize' | 'expand'>('fix');

	// AI Token / Key Management in Modal
	let showAiKeyConfig = $state(false);
	let aiHasKey = $state(false);
	let aiCustomKeyInput = $state('');
	let isSavingAiKey = $state(false);
	let aiMaskedKey = $state('');

	const textColors = [
		{ label: 'Default', value: '' },
		{ label: 'Indigo', value: '#4f46e5' },
		{ label: 'Emerald', value: '#059669' },
		{ label: 'Rose', value: '#e11d48' },
		{ label: 'Amber', value: '#d97706' },
		{ label: 'Blue', value: '#2563eb' },
		{ label: 'Purple', value: '#9333ea' },
		{ label: 'Dark Slate', value: '#0f172a' },
		{ label: 'Light Muted', value: '#94a3b8' }
	];

	const highlightColors = [
		{ label: 'Kuning', value: '#fef08a', bgClass: 'bg-yellow-200' },
		{ label: 'Hijau', value: '#bbf7d0', bgClass: 'bg-green-200' },
		{ label: 'Biru', value: '#bfdbfe', bgClass: 'bg-blue-200' },
		{ label: 'Merah Muda', value: '#fbcfe8', bgClass: 'bg-pink-200' },
		{ label: 'Ungu', value: '#e9d5ff', bgClass: 'bg-purple-200' },
		{ label: 'Oranye', value: '#fed7aa', bgClass: 'bg-orange-200' }
	];

	// Stats
	let wordCount = $derived.by(() => {
		if (!value) return 0;
		const text = value.replace(/<[^>]*>/g, ' ').trim();
		if (!text) return 0;
		return text.split(/\s+/).filter(Boolean).length;
	});

	let charCount = $derived.by(() => {
		if (!value) return 0;
		const text = value.replace(/<[^>]*>/g, '');
		return text.length;
	});

	let readTimeMinutes = $derived.by(() => {
		return Math.max(1, Math.ceil(wordCount / 200));
	});

	// Custom DivBlock to prevent stripping generic container tags & callouts
	const DivBlock = Node.create({
		name: 'divBlock',
		group: 'block',
		content: 'block*',
		defining: true,
		isolating: true,
		addAttributes() {
			return {
				class: {
					default: null,
					parseHTML: (element) => element.getAttribute('class'),
					renderHTML: (attributes) => (attributes.class ? { class: attributes.class } : {})
				},
				style: {
					default: null,
					parseHTML: (element) => element.getAttribute('style'),
					renderHTML: (attributes) => (attributes.style ? { style: attributes.style } : {})
				}
			};
		},
		parseHTML() {
			return [{ tag: 'div' }];
		},
		renderHTML({ HTMLAttributes }) {
			return ['div', HTMLAttributes, 0];
		}
	});

	const SupMark = Mark.create({
		name: 'sup',
		addAttributes() {
			return {
				class: {
					default: 'footnote-ref',
					parseHTML: (element) => element.getAttribute('class'),
					renderHTML: (attributes) => ({ class: attributes.class })
				},
				title: {
					default: null,
					parseHTML: (element) => element.getAttribute('title'),
					renderHTML: (attributes) => (attributes.title ? { title: attributes.title } : {})
				},
				'data-footnote-num': {
					default: null,
					parseHTML: (element) => element.getAttribute('data-footnote-num'),
					renderHTML: (attributes) =>
						attributes['data-footnote-num'] ? { 'data-footnote-num': attributes['data-footnote-num'] } : {}
				}
			};
		},
		parseHTML() {
			return [{ tag: 'sup' }];
		},
		renderHTML({ HTMLAttributes }) {
			return ['sup', HTMLAttributes, 0];
		}
	});

	const ChartBlock = Node.create({
		name: 'chartBlock',
		group: 'block',
		atom: true,
		selectable: true,
		draggable: true,
		addAttributes() {
			return {
				svgContent: {
					default: '',
					parseHTML: (el) => el.getAttribute('data-chart-svg') || encodeURIComponent(el.innerHTML),
					renderHTML: (attrs) => ({ 'data-chart-svg': attrs.svgContent })
				}
			};
		},
		parseHTML() {
			return [{ tag: 'div[data-academic-chart]' }];
		},
		renderHTML({ HTMLAttributes }) {
			const dom = document.createElement('div');
			dom.setAttribute('data-academic-chart', 'true');
			dom.className =
				'academic-chart-card my-6 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs select-none';
			if (HTMLAttributes['data-chart-svg']) {
				dom.setAttribute('data-chart-svg', HTMLAttributes['data-chart-svg']);
				dom.innerHTML = decodeURIComponent(HTMLAttributes['data-chart-svg']);
			}
			return dom;
		},
		addNodeView() {
			return ({ node }) => {
				const dom = document.createElement('div');
				dom.setAttribute('data-academic-chart', 'true');
				dom.className =
					'academic-chart-card my-6 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs select-none transition-all';
				if (node.attrs.svgContent) {
					dom.setAttribute('data-chart-svg', node.attrs.svgContent);
					dom.innerHTML = decodeURIComponent(node.attrs.svgContent);
				}
				return {
					dom,
					selectNode: () => dom.classList.add('ring-2', 'ring-indigo-500', 'shadow-md'),
					deselectNode: () => dom.classList.remove('ring-2', 'ring-indigo-500', 'shadow-md')
				};
			};
		}
	});

	// Custom Image Extension with 5 Text Wrapping Modes & Resizing
	const CustomImage = Image.extend({
		name: 'image',
		addAttributes() {
			return {
				...this.parent?.(),
				width: {
					default: null,
					parseHTML: (element) => element.getAttribute('width') || element.style.width || null,
					renderHTML: (attributes) => {
						if (!attributes.width) return {};
						return { width: attributes.width };
					}
				},
				height: {
					default: null,
					parseHTML: (element) => element.getAttribute('height') || element.style.height || null,
					renderHTML: (attributes) => {
						if (!attributes.height) return {};
						return { height: attributes.height };
					}
				},
				layout: {
					default: 'break',
					parseHTML: (element) => element.getAttribute('data-layout') || 'break',
					renderHTML: (attributes) => {
						return { 'data-layout': attributes.layout || 'break' };
					}
				},
				alignment: {
					default: 'center',
					parseHTML: (element) => element.getAttribute('data-align') || 'center',
					renderHTML: (attributes) => {
						return { 'data-align': attributes.alignment || 'center' };
					}
				},
				caption: {
					default: null,
					parseHTML: (element) => element.getAttribute('data-caption') || null,
					renderHTML: (attributes) => {
						if (!attributes.caption) return {};
						return { 'data-caption': attributes.caption };
					}
				}
			};
		},
		renderHTML({ HTMLAttributes }) {
			const { layout = 'break', alignment = 'center', width, height } = HTMLAttributes;
			let style = '';
			const classList = ['tiptap-doc-image', 'transition-all', 'rounded-lg', 'cursor-pointer'];

			if (width) {
				const wVal = typeof width === 'number' || /^\d+$/.test(String(width)) ? `${width}px` : width;
				style += `width: ${wVal}; `;
			}
			if (height && height !== 'auto') {
				const hVal = typeof height === 'number' || /^\d+$/.test(String(height)) ? `${height}px` : height;
				style += `height: ${hVal}; `;
			}

			if (layout === 'inline') {
				style += 'display: inline-block; vertical-align: baseline; margin: 0 4px; ';
				classList.push('image-layout-inline');
			} else if (layout === 'wrap-left') {
				style += 'float: left; margin: 8px 16px 8px 0; clear: left; ';
				classList.push('image-layout-wrap-left');
			} else if (layout === 'wrap-right') {
				style += 'float: right; margin: 8px 0 8px 16px; clear: right; ';
				classList.push('image-layout-wrap-right');
			} else if (layout === 'behind') {
				style += 'position: relative; z-index: 0; opacity: 0.6; display: block; margin: 12px auto; ';
				classList.push('image-layout-behind');
			} else if (layout === 'in-front') {
				style += 'position: relative; z-index: 10; display: block; margin: 12px auto; box-shadow: 0 4px 16px rgba(0,0,0,0.15); ';
				classList.push('image-layout-in-front');
			} else {
				// 'break' (Pisahkan teks)
				style += 'display: block; clear: both; ';
				if (alignment === 'left') {
					style += 'margin: 16px auto 16px 0; ';
				} else if (alignment === 'right') {
					style += 'margin: 16px 0 16px auto; ';
				} else {
					style += 'margin: 16px auto; ';
				}
				classList.push('image-layout-break');
			}

			const attrs = mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
				style: style.trim(),
				class: classList.join(' ')
			});

			return ['img', attrs];
		}
	});

	const PaginationPluginKey = new PluginKey('pagination');

	const PaginationExtension = Extension.create({
		name: 'pagination',
		addProseMirrorPlugins() {
			return [
				new Plugin({
					key: PaginationPluginKey,
					state: {
						init() {
							return DecorationSet.empty;
						},
						apply(tr, set) {
							const meta = tr.getMeta(PaginationPluginKey);
							if (meta !== undefined) return meta;
							return set.map(tr.mapping, tr.doc);
						}
					},
					props: {
						decorations(state) {
							return this.getState(state);
						}
					}
				})
			];
		}
	});

	function escapeHtml(str: string): string {
		return String(str || '')
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#039;');
	}

	function toRomanNumber(num: number): string {
		const lookup: Record<string, number> = {
			m: 1000, cm: 900, d: 500, cd: 400,
			c: 100, xc: 90, l: 50, xl: 40,
			x: 10, ix: 9, v: 5, iv: 4, i: 1
		};
		let roman = '';
		let n = num;
		for (const i in lookup) {
			while (n >= lookup[i]) {
				roman += i;
				n -= lookup[i];
			}
		}
		return roman;
	}

	interface PageNumberDetail {
		text: string;
		rawNumber: number;
		isHidden: boolean;
		isEven: boolean;
		align: 'left' | 'right' | 'center';
	}

	function formatPageNumber(pageOffset: number, settings: any, baseIndex: number = 0): PageNumberDetail {
		const start = typeof settings?.startPageNumber === 'number' && settings.startPageNumber > 0
			? settings.startPageNumber
			: (baseIndex + 1);
		const num = start + pageOffset;
		const isFirstPage = pageOffset === 0;
		const isHidden = !!settings?.differentFirstPage && isFirstPage;
		const isEven = num % 2 === 0;

		const format = settings?.sectionZone === 'front_matter' ? 'roman' : (settings?.pageNumberFormat || 'arabic');
		let text = '';
		if (format === 'roman') {
			text = toRomanNumber(num);
		} else if (format === 'hal') {
			text = `Hal. ${num}`;
		} else if (format === 'halaman') {
			text = `Halaman ${num}`;
		} else {
			text = String(num);
		}

		let align: 'left' | 'right' | 'center' = settings?.pageNumberPosition || 'right';
		if (settings?.differentOddEven) {
			align = isEven ? 'left' : 'right';
		}

		return { text, rawNumber: num, isHidden, isEven, align };
	}

	function createPageBreakWidget(
		breakPageNumber: number,
		settings: any,
		pageDetailN: PageNumberDetail,
		pageDetailNext: PageNumberDetail
	): HTMLElement {
		const wrapper = document.createElement('div');
		wrapper.className = 'tiptap-page-break-widget my-0 select-none pointer-events-auto block transition-colors';
		wrapper.setAttribute('data-page-break', 'true');
		wrapper.setAttribute('contenteditable', 'false');

		const showFooter = settings?.showFooter !== false;
		const showHeader = settings?.showHeader !== false;
		const showDivider = settings?.showDivider !== false;
		const footerLeftText = settings?.footerLeft || defaultFooterLeft;
		const headerLeftText = settings?.headerLeft || 'UNIVERSITAS NAHDLATUL ULAMA PURWOKERTO';
		const headerRightText = settings?.headerRight || 'BUKU LAPORAN TAHUNAN';
		const mLeft = typeof settings?.margins?.left === 'number' ? settings.margins.left : 2.54;
		const mRight = typeof settings?.margins?.right === 'number' ? settings.margins.right : 2.54;
		const bleedStyle = `margin-left: -${mLeft}cm; margin-right: -${mRight}cm;`;
		const barStyle = `${bleedStyle} padding: 0.75rem ${mRight}cm 0.75rem ${mLeft}cm; -webkit-print-color-adjust: exact; print-color-adjust: exact;`;

		let html = '';

		// 1. Bottom of Page N (Previous Page Running Footer - Full-Bleed Executive Green & Gold)
		if (showFooter) {
			const alignLeft = pageDetailN.align === 'left';
			const numHtml = pageDetailN.isHidden
				? `<span class="cursor-help rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[10px] text-amber-200 italic" title="Nomor disembunyikan pada halaman judul bab (Different First Page)">(Halaman 1 • Judul Bab)</span>`
				: `<span class="rounded-full border border-amber-400/45 bg-amber-400/20 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-300">${escapeHtml(pageDetailN.text)}</span>`;

			html += `
				<div class="relative mt-6 flex items-center justify-between border-t-2 border-amber-400 bg-linear-to-r from-emerald-950 via-emerald-900 to-emerald-800 text-xs text-amber-100 select-none dark:from-emerald-950 dark:via-emerald-900 dark:to-teal-950 ${alignLeft ? 'flex-row-reverse' : ''}" style="${barStyle}">
					<span class="absolute top-0 bottom-0 left-0 w-1.5 bg-linear-to-b from-amber-300 via-amber-400 to-yellow-500"></span>
					<span class="font-mono text-[11px] font-medium text-amber-100 truncate ${alignLeft ? 'text-right' : 'text-left'}">${escapeHtml(footerLeftText)}</span>
					<div class="shrink-0 flex items-center gap-1.5">
						${numHtml}
					</div>
				</div>
			`;
		}

		// 2. The Desk Gap (Separates Sheet N and Sheet N+1, cutting cleanly edge-to-edge across the A4 paper)
		html += `
			<div class="tiptap-desk-gap h-7 bg-[#f0f4f9] dark:bg-slate-950 border-y border-slate-300/80 dark:border-slate-800 shadow-[inset_0_2px_5px_rgba(0,0,0,0.08)] flex items-center justify-center select-none cursor-default" style="${bleedStyle}">
				<span class="text-[9px] font-mono tracking-widest uppercase text-slate-500 dark:text-slate-400 bg-white/95 dark:bg-slate-900/95 px-2.5 py-0.5 rounded-full border border-slate-200/80 dark:border-slate-700 shadow-xs">
					Halaman ${escapeHtml(pageDetailNext.text)}
				</span>
			</div>
		`;

		// 3. Top of Page N+1 (Next Page Running Header - Full-Bleed Executive Green & Gold)
		if (showHeader) {
			html += `
				<div class="relative mb-5 flex items-center justify-between bg-linear-to-r from-emerald-950 via-emerald-900 to-emerald-800 font-mono text-[11px] tracking-wider uppercase text-amber-100 select-none dark:from-emerald-950 dark:via-emerald-900 dark:to-teal-950 ${showDivider ? 'border-b-2 border-amber-400' : 'border-b border-emerald-800/40'}" style="${barStyle}">
					<span class="absolute top-0 bottom-0 left-0 w-1.5 bg-linear-to-b from-amber-300 via-amber-400 to-yellow-500"></span>
					<span class="truncate font-semibold text-amber-100">${escapeHtml(headerLeftText)}</span>
					<span class="truncate font-semibold text-amber-300">${escapeHtml(headerRightText)}</span>
				</div>
			`;
		} else {
			html += `<div class="pt-4"></div>`;
		}

		wrapper.innerHTML = html;
		return wrapper;
	}

	let paginationTimer: any = null;
	let lastBreakPositions: number[] = [];

	function schedulePagination() {
		if (typeof window === 'undefined' || variant !== 'document') return;
		if (paginationTimer) clearTimeout(paginationTimer);
		paginationTimer = setTimeout(() => {
			recomputePagination();
		}, 40);
	}

	function recomputePagination() {
		if (!editor || !editor.view || isHtmlMode || variant !== 'document') return;

		const view = editor.view;
		const doc = view.state.doc;
		if (!doc || doc.childCount === 0) {
			if (pageCount !== 1) pageCount = 1;
			if (lastBreakPositions.length > 0) {
				lastBreakPositions = [];
				const tr = view.state.tr.setMeta(PaginationPluginKey, DecorationSet.empty);
				view.dispatch(tr);
			}
			return;
		}

		// Filter out existing page break widgets from DOM when measuring content block heights
		const domChildren = Array.from(view.dom.children).filter(
			(el) => !el.classList.contains('tiptap-page-break-widget') && !el.hasAttribute('data-page-break')
		) as HTMLElement[];

		let currentPageHeight = 0;
		let pageNum = 1;
		const breaks: { pos: number; pageNumber: number }[] = [];

		// Dynamic content budget based on paper size, orientation, and margins
		const marginVerticalPx = Math.round(((currentMargins.top || 2.54) + (currentMargins.bottom || 2.54)) * 37.8);
		const page1Budget = Math.max(300, paperHeightPx - marginVerticalPx - 80);
		const pageNBudget = Math.max(300, paperHeightPx - marginVerticalPx - 40);

		let childIndex = 0;
		doc.forEach((node, offset) => {
			const dom = domChildren[childIndex];
			childIndex++;

			let h = 24;
			if (dom && dom.offsetHeight) {
				const style = window.getComputedStyle(dom);
				const mt = parseFloat(style.marginTop) || 0;
				const mb = parseFloat(style.marginBottom) || 0;
				h = Math.max(16, dom.offsetHeight + mt + mb);
			}

			const maxBudget = pageNum === 1 ? page1Budget : pageNBudget;
			const isManualBreak = node.attrs?.['data-manual-break'] || (dom && dom.hasAttribute('data-manual-break'));

			if ((currentPageHeight > 0 && currentPageHeight + h > maxBudget) || isManualBreak) {
				breaks.push({ pos: offset, pageNumber: pageNum });
				pageNum++;
				currentPageHeight = h;
			} else {
				currentPageHeight += h;
			}
		});

		const newPageCount = pageNum;
		if (pageCount !== newPageCount) {
			pageCount = newPageCount;
		}

		// Compare with lastBreakPositions to avoid redundant dispatches
		const breakPositions = breaks.map((b) => b.pos);
		const isSame =
			breakPositions.length === lastBreakPositions.length &&
			breakPositions.every((pos, i) => pos === lastBreakPositions[i]);

		if (isSame) return;
		lastBreakPositions = breakPositions;

		const decorations = breaks.map((b, idx) => {
			const pN = formatPageNumber(idx, layoutSettings, baseSectionIndex);
			const pNext = formatPageNumber(idx + 1, layoutSettings, baseSectionIndex);
			return Decoration.widget(
				b.pos,
				() => createPageBreakWidget(b.pageNumber, layoutSettings, pN, pNext),
				{ side: -1, key: `page-break-${b.pageNumber}-${b.pos}`, stopEvent: () => true }
			);
		});

		const newDecoSet = DecorationSet.create(doc, decorations);
		const tr = view.state.tr.setMeta(PaginationPluginKey, newDecoSet);
		view.dispatch(tr);
	}

	export function insertPageBreak() {
		if (!editor || isHtmlMode) return;
		editor.chain().focus().insertContent('<p data-manual-break="true"><br></p>').run();
		schedulePagination();
	}

	export function insertChart(chartHtml: string) {
		if (!editor || isHtmlMode) return;
		editor.chain().focus().insertContent({
			type: 'chartBlock',
			attrs: {
				svgContent: encodeURIComponent(chartHtml)
			}
		}).run();
		schedulePagination();
	}

	const TextIndentExtension = Extension.create({
		name: 'textIndent',
		addGlobalAttributes() {
			return [
				{
					types: ['paragraph', 'heading'],
					attributes: {
						textIndent: {
							default: null,
							parseHTML: (element) => element.style.textIndent || null,
							renderHTML: (attributes) =>
								attributes.textIndent ? { style: `text-indent: ${attributes.textIndent}` } : {}
						}
					}
				}
			];
		}
	});

	onMount(() => {
		if (!editorEl) return;

		editor = new Editor({
			element: editorEl,
			editable: !disabled,
			extensions: [
				StarterKit.configure({
					heading: {
						levels: [1, 2, 3]
					},
					link: false,
					underline: false
				}),
				DivBlock,
				SupMark,
				ChartBlock,
				TextIndentExtension,
				PaginationExtension,
				Underline,
				TextStyle,
				FontFamily,
				FontSize,
				Color,
				Highlight.configure({
					multicolor: true
				}),
				TextAlign.configure({
					types: ['heading', 'paragraph', 'blockquote', 'listItem']
				}),
				TableKit.configure({
					table: {
						resizable: true
					}
				}),
				TaskList,
				TaskItem.configure({
					nested: true
				}),
				CustomImage.configure({
					inline: false,
					allowBase64: true
				}),
				Link.configure({
					openOnClick: false,
					HTMLAttributes: {
						class: 'text-indigo-600 dark:text-indigo-400 underline font-medium hover:text-indigo-500'
					}
				}),
				Youtube.configure({
					inline: false,
					HTMLAttributes: {
						class: 'rounded-xl overflow-hidden my-4'
					}
				}),
				Placeholder.configure({
					placeholder: placeholder
				})
			],
			content: value || '',
			editorProps: {
				attributes: {
					class:
						variant === 'document'
							? 'prose prose-slate dark:prose-invert max-w-none focus:outline-none min-h-[inherit] text-sm sm:text-base leading-relaxed font-serif text-slate-800 dark:text-slate-200'
							: 'prose prose-slate dark:prose-invert max-w-none focus:outline-none min-h-[inherit] text-base leading-relaxed p-4'
				},
				handleKeyDown: (view, event) => {
					if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
						event.preventDefault();
						openLinkModal();
						return true;
					}
					if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
						event.preventDefault();
						insertPageBreak();
						return true;
					}
					if ((event.ctrlKey || event.metaKey) && event.altKey && (event.key === 'c' || event.key === 'C')) {
						event.preventDefault();
						copyFormat(false);
						return true;
					}
					if ((event.ctrlKey || event.metaKey) && event.altKey && (event.key === 'v' || event.key === 'V')) {
						event.preventDefault();
						applyStoredFormat();
						return true;
					}
					// Ctrl + Alt + M: Beri Komentar (Document Studio shortcut)
					if ((event.ctrlKey || event.metaKey) && event.altKey && (event.key === 'm' || event.key === 'M')) {
						event.preventDefault();
						handleTriggerComment();
						return true;
					}
					if (event.key === 'Escape') {
						if (formatPainterActive) {
							event.preventDefault();
							cancelFormatPainter();
							return true;
						}
						if (activeImageEl) {
							event.preventDefault();
							deselectImage();
							return true;
						}
					}
					return false;
				},
				handleClick: (view, pos, event) => {
					const target = event.target as HTMLElement;
					if (target && target.tagName === 'IMG') {
						selectImage(target as HTMLImageElement, pos);
						return true;
					}
					if (!target.closest('.tiptap-image-overlay')) {
						deselectImage();
					}
					return false;
				},
				handleDOMEvents: {
					click: (view, event) => {
						const target = event.target as HTMLElement;
						if (target && target.tagName === 'IMG') {
							const pos = view.posAtDOM(target, 0);
							selectImage(target as HTMLImageElement, pos);
							return false;
						}
						// Klik penanda catatan kaki [1]
						if (target && target.classList.contains('tiptap-footnote-ref')) {
							const id = target.getAttribute('data-footnote-id');
							if (id) {
								scrollToFootnoteEntry(id);
								return true;
							}
						}
						return false;
					},
					mouseup: () => {
						if (formatPainterActive && editor) {
							const { from, to } = editor.state.selection;
							if (from !== to) {
								setTimeout(() => {
									applyStoredFormat();
								}, 10);
							}
						}
						return false;
					}
				},
				handlePaste: (view, event) => {
					const items = event.clipboardData?.items;
					if (!items) return false;
					for (let i = 0; i < items.length; i++) {
						if (items[i].type.indexOf('image') !== -1) {
							const file = items[i].getAsFile();
							if (file) {
								event.preventDefault();
								uploadAndInsertImage(file);
								return true;
							}
						}
					}
					return false;
				},
				handleDrop: (view, event, slice, moved) => {
					if (!moved && event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]) {
						const file = event.dataTransfer.files[0];
						if (file.type.startsWith('image/')) {
							event.preventDefault();
							uploadAndInsertImage(file);
							return true;
						}
					}
					return false;
				}
			},
			onUpdate: ({ editor: ed }) => {
				const html = ed.getHTML();
				if (html !== lastSyncedValue) {
					lastSyncedValue = html;
					value = html;
				}
				editorTick++;
				syncCursorFormatting();
				if (variant === 'document') {
					schedulePagination();
					syncFootnotesFromEditor();
				}
			},
			onTransaction: () => {
				editorTick++;
				syncCursorFormatting();
			}
		});

		if (typeof document !== 'undefined') {
			document.addEventListener('click', handleDocumentClick);
		}

		if (typeof window !== 'undefined') {
			window.addEventListener('resize', updateImageOverlayPosition);
			window.addEventListener('scroll', updateImageOverlayPosition, true);
		}

		if (variant === 'document') {
			tick().then(() => {
				schedulePagination();
				syncFootnotesFromEditor();
			});
		}
	});

	let lastAppliedEditable: boolean | null = null;

	$effect(() => {
		const targetEditable = !disabled;
		const ed = editor;
		if (ed && !ed.isDestroyed) {
			if (lastAppliedEditable !== targetEditable) {
				lastAppliedEditable = targetEditable;
				untrack(() => {
					ed.setEditable(targetEditable, false);
				});
			}
		}
	});

	$effect(() => {
		if (variant === 'document' && layoutSettings) {
			const _h = layoutSettings.showHeader;
			const _f = layoutSettings.showFooter;
			const _d = layoutSettings.showDivider;
			const _hl = layoutSettings.headerLeft;
			const _hr = layoutSettings.headerRight;
			const _fl = layoutSettings.footerLeft;
			const _fmt = layoutSettings.pageNumberFormat;
			const _st = layoutSettings.startPageNumber;
			const _col = layoutSettings.columnCount;
			if (editor && editor.view) {
				editor.view.dom.classList.toggle('columns-2', _col === 2);
			}
			schedulePagination();
		}
	});

	onDestroy(() => {
		if (paginationTimer) {
			clearTimeout(paginationTimer);
			paginationTimer = null;
		}
		if (typeof document !== 'undefined') {
			document.removeEventListener('click', handleDocumentClick);
		}
		if (typeof window !== 'undefined') {
			window.removeEventListener('resize', updateImageOverlayPosition);
			window.removeEventListener('scroll', updateImageOverlayPosition, true);
			window.removeEventListener('mousemove', onImageResizeMove);
			window.removeEventListener('mouseup', onImageResizeUp);
		}
		if (editor) {
			editor.destroy();
			editor = null;
		}
	});

	function handleDocumentClick(e: MouseEvent) {
		const target = e.target as HTMLElement;
		if (!target) return;

		// Seleksi Gambar Dokumen (Document Studio Style)
		if (target.tagName === 'IMG' && target.closest('.tiptap')) {
			const pos = editor?.view ? editor.view.posAtDOM(target, 0) : undefined;
			selectImage(target as HTMLImageElement, pos);
		} else if (activeImageEl && !target.closest('.tiptap-image-overlay') && !target.closest('.tiptap-image-floating-bar')) {
			deselectImage();
		}

		if (showColorPicker && !target.closest('.color-picker-container')) {
			showColorPicker = false;
		}
		if (showHighlightPicker && !target.closest('.highlight-picker-container')) {
			showHighlightPicker = false;
		}
		if (showCalloutDropdown && !target.closest('.callout-dropdown-container')) {
			showCalloutDropdown = false;
		}
		if (showStyleDropdown && !target.closest('.style-dropdown-container')) {
			showStyleDropdown = false;
		}
		if (showFontDropdown && !target.closest('.font-dropdown-container')) {
			showFontDropdown = false;
		}
		if (showZoomDropdown && !target.closest('.zoom-dropdown-container')) {
			showZoomDropdown = false;
		}
	}

	function syncCursorFormatting() {
		if (!editor || isHtmlMode) return;
		const attrs = editor.getAttributes('textStyle');

		// 1. Sinkronkan Font Family
		if (attrs.fontFamily && currentFontFamily !== attrs.fontFamily) {
			currentFontFamily = attrs.fontFamily;
		} else if (!attrs.fontFamily && currentFontFamily !== 'Arial') {
			currentFontFamily = 'Arial';
		}

		// 2. Sinkronkan Font Size
		let newSize = 11;
		if (attrs.fontSize) {
			const parsed = parseInt(String(attrs.fontSize), 10);
			if (!isNaN(parsed)) newSize = parsed;
		} else if (editor.isActive('heading', { level: 1 })) {
			newSize = 24;
		} else if (editor.isActive('heading', { level: 2 })) {
			newSize = 18;
		} else if (editor.isActive('heading', { level: 3 })) {
			newSize = 14;
		}

		if (currentFontSize !== newSize) {
			currentFontSize = newSize;
		}
	}

	function applyFontFamily(font: string) {
		currentFontFamily = font;
		showFontDropdown = false;
		if (!editor || isHtmlMode) return;
		if (editor.state.selection.empty) {
			editor.chain().focus().extendMarkRange('textStyle').setFontFamily(font).run();
		} else {
			editor.chain().focus().setFontFamily(font).run();
		}
	}

	function applyFontSize(size: number) {
		const clamped = Math.max(6, Math.min(96, size));
		currentFontSize = clamped;
		if (!editor || isHtmlMode) return;
		const sizeStr = `${clamped}pt`;
		if (editor.state.selection.empty) {
			editor.chain().focus().extendMarkRange('textStyle').setFontSize(sizeStr).run();
		} else {
			editor.chain().focus().setFontSize(sizeStr).run();
		}
	}

	function stepFontSize(delta: number) {
		applyFontSize(currentFontSize + delta);
	}

	// Format Painter (Kuas Format) State & Methods
	interface StoredFormat {
		bold: boolean;
		italic: boolean;
		underline: boolean;
		strike: boolean;
		color?: string;
		highlight?: string;
		fontFamily?: string;
		fontSize?: string;
		headingLevel?: 1 | 2 | 3 | null;
		textAlign?: 'left' | 'center' | 'right' | 'justify';
	}

	let formatPainterActive = $state(false);
	let formatPainterPersistent = $state(false);
	let storedFormat = $state<StoredFormat | null>(null);

	export function copyFormat(persistent: boolean = false) {
		if (!editor || isHtmlMode) return;

		const attrs = editor.getAttributes('textStyle') || {};
		const highlightAttrs = editor.getAttributes('highlight') || {};

		let headingLevel: 1 | 2 | 3 | null = null;
		if (editor.isActive('heading', { level: 1 })) headingLevel = 1;
		else if (editor.isActive('heading', { level: 2 })) headingLevel = 2;
		else if (editor.isActive('heading', { level: 3 })) headingLevel = 3;

		let align: 'left' | 'center' | 'right' | 'justify' = 'left';
		if (editor.isActive({ textAlign: 'center' })) align = 'center';
		else if (editor.isActive({ textAlign: 'right' })) align = 'right';
		else if (editor.isActive({ textAlign: 'justify' })) align = 'justify';

		storedFormat = {
			bold: editor.isActive('bold'),
			italic: editor.isActive('italic'),
			underline: editor.isActive('underline'),
			strike: editor.isActive('strike'),
			color: attrs.color || undefined,
			highlight: highlightAttrs.color || undefined,
			fontFamily: attrs.fontFamily || undefined,
			fontSize: attrs.fontSize || undefined,
			headingLevel,
			textAlign: align
		};

		formatPainterActive = true;
		formatPainterPersistent = persistent;
		toast.success(
			persistent
				? 'Kuas Format aktif terus (Double-Click). Sorot teks target untuk menerapkan gaya.'
				: 'Kuas Format aktif. Sorot teks target untuk menerapkan gaya format.'
		);
	}

	export function applyStoredFormat() {
		if (!editor || isHtmlMode || !storedFormat) return;

		let chain = editor.chain().focus();

		// 1. Unset marks on target selection
		chain = chain.unsetAllMarks();

		// 2. Apply text marks
		if (storedFormat.bold) chain = chain.setBold();
		if (storedFormat.italic) chain = chain.setItalic();
		if (storedFormat.underline) chain = chain.setUnderline();
		if (storedFormat.strike) chain = chain.setStrike();
		if (storedFormat.color) chain = chain.setColor(storedFormat.color);
		if (storedFormat.highlight) chain = chain.setHighlight({ color: storedFormat.highlight });
		if (storedFormat.fontFamily) chain = chain.setFontFamily(storedFormat.fontFamily);
		if (storedFormat.fontSize) chain = chain.setFontSize(storedFormat.fontSize);

		// 3. Apply heading or paragraph
		if (storedFormat.headingLevel) {
			chain = chain.toggleHeading({ level: storedFormat.headingLevel });
		} else {
			chain = chain.setParagraph();
		}

		if (storedFormat.textAlign) {
			chain = chain.setTextAlign(storedFormat.textAlign);
		}

		chain.run();

		if (!formatPainterPersistent) {
			formatPainterActive = false;
			storedFormat = null;
			toast.success('Gaya format berhasil diterapkan!');
		}
	}

	export function cancelFormatPainter() {
		if (formatPainterActive) {
			formatPainterActive = false;
			formatPainterPersistent = false;
			storedFormat = null;
		}
	}

	function getCurrentHeadingLabel(): string {
		// eslint-disable-next-line @typescript-eslint/no-unused-expressions
		editorTick;
		if (!editor) return 'Teks normal';
		if (editor.isActive('heading', { level: 1 })) return 'Judul 1';
		if (editor.isActive('heading', { level: 2 })) return 'Judul 2';
		if (editor.isActive('heading', { level: 3 })) return 'Judul 3';
		return 'Teks normal';
	}

	// Sync value changes from outside (e.g. parent data load after fetch)
	$effect(() => {
		const currentVal = value;
		if (currentVal === lastSyncedValue) return;
		lastSyncedValue = currentVal;

		untrack(() => {
			if (isHtmlMode) {
				rawHtml = currentVal || '';
			} else if (editor && !editor.isDestroyed) {
				const currentDocHtml = editor.getHTML();
				const isBothEmpty = (!currentVal || currentVal === '<p></p>') && (!currentDocHtml || currentDocHtml === '<p></p>');
				if (!isBothEmpty && currentVal !== currentDocHtml) {
					editor.commands.setContent(currentVal || '', { emitUpdate: false });
				}
			}
		});
	});

	function isActive(nameOrAttrs: string | Record<string, any>, opts?: any): boolean {
		if (!editor) return false;
		// eslint-disable-next-line @typescript-eslint/no-unused-expressions
		editorTick;
		return editor.isActive(nameOrAttrs as any, opts);
	}

	function isTableActive(): boolean {
		return isActive('table');
	}

	function formatHtml(html: string): string {
		if (!html) return '';
		let formatted = '';
		let indent = 0;
		const tab = '  ';

		const tokens = html.trim().split(/(<[^>]+>)/g).filter(Boolean);
		const blockTags = new Set([
			'p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
			'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
			'blockquote', 'pre', 'hr', 'section', 'article', 'header', 'footer'
		]);
		const voidTags = new Set(['br', 'hr', 'img', 'input', 'source']);

		for (let i = 0; i < tokens.length; i++) {
			const token = tokens[i];
			if (token.startsWith('<') && token.endsWith('>')) {
				const isClosing = token.startsWith('</');
				const tagName = token.replace(/<|\/|>|\s.*/g, '').toLowerCase();
				const isSelfClosing = token.endsWith('/>') || voidTags.has(tagName);
				const isBlock = blockTags.has(tagName);

				if (isClosing) {
					indent = Math.max(0, indent - 1);
					if (isBlock) {
						if (['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'td', 'th'].includes(tagName)) {
							formatted += token + '\n';
						} else {
							if (formatted && !formatted.endsWith('\n')) formatted += '\n';
							formatted += tab.repeat(indent) + token + '\n';
						}
					} else {
						formatted += token;
					}
				} else if (isSelfClosing) {
					if (isBlock) {
						if (formatted && !formatted.endsWith('\n')) formatted += '\n';
						formatted += tab.repeat(indent) + token + '\n';
					} else {
						formatted += token;
					}
				} else {
					if (isBlock) {
						if (formatted && !formatted.endsWith('\n')) formatted += '\n';
						formatted += tab.repeat(indent) + token;
						if (!['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'td', 'th'].includes(tagName)) {
							formatted += '\n';
						}
						indent++;
					} else {
						formatted += token;
					}
				}
			} else {
				formatted += token;
			}
		}
		return formatted.trim();
	}

	async function toggleHtmlMode() {
		try {
			if (isHtmlMode) {
				isHtmlMode = false;
				await tick();
				if (editor && !editor.isDestroyed) {
					const cleanHtml = rawHtml || '';
					lastSyncedValue = cleanHtml;
					value = cleanHtml;
					editor.commands.setContent(cleanHtml, { emitUpdate: false });
					editorTick++;
					editor.commands.focus();
					toast.success(i18n.locale === 'id' ? 'Tampilan visual diperbarui dari kode HTML' : 'Visual editor updated from HTML code');
				}
			} else {
				const currentContent = editor ? editor.getHTML() : (value || '');
				rawHtml = formatHtml(currentContent);
				lastSyncedValue = rawHtml;
				value = rawHtml;
				isHtmlMode = true;
			}
		} catch (err) {
			console.error('Error toggling HTML mode:', err);
			isHtmlMode = !isHtmlMode;
			if (isHtmlMode) {
				rawHtml = value || '';
				lastSyncedValue = rawHtml;
			}
		}
	}

	function prettifyHtml() {
		rawHtml = formatHtml(rawHtml || (editor ? editor.getHTML() : value));
		lastSyncedValue = rawHtml;
		value = rawHtml;
		toast.success(i18n.locale === 'id' ? 'Format kode HTML berhasil dirapikan' : 'HTML code formatted successfully');
	}

	function copyHtmlSource() {
		if (typeof navigator !== 'undefined' && navigator.clipboard) {
			navigator.clipboard.writeText(rawHtml || '');
			toast.success(i18n.locale === 'id' ? 'Kode HTML berhasil disalin ke clipboard' : 'HTML code copied to clipboard');
		}
	}

	function applyInsertHtml() {
		if (!insertHtmlSnippet.trim()) {
			showInsertHtmlModal = false;
			return;
		}
		if (isHtmlMode) {
			rawHtml = (rawHtml ? rawHtml + '\n' : '') + insertHtmlSnippet;
			lastSyncedValue = rawHtml;
			value = rawHtml;
		} else if (editor) {
			editor.chain().focus().insertContent(insertHtmlSnippet).run();
		}
		showInsertHtmlModal = false;
		insertHtmlSnippet = '';
		toast.success(i18n.locale === 'id' ? 'Potongan kode HTML berhasil disisipkan!' : 'HTML snippet inserted!');
	}

	// Link helpers
	function openLinkModal() {
		if (!editor) return;
		const previousUrl = editor.getAttributes('link').href || '';
		linkUrl = previousUrl;
		const { from, to } = editor.state.selection;
		linkText = editor.state.doc.textBetween(from, to, ' ');
		linkOpenNewTab = true;
		showLinkModal = true;
	}

	function applyLink() {
		if (!editor) return;
		const href = linkUrl.trim();
		if (!href) {
			editor.chain().focus().unsetLink().run();
			showLinkModal = false;
			return;
		}

		const textToInsert = linkText.trim() || href;
		if (editor.state.selection.empty) {
			editor
				.chain()
				.focus()
				.insertContent({
					type: 'text',
					text: textToInsert,
					marks: [
						{
							type: 'link',
							attrs: {
								href,
								target: linkOpenNewTab ? '_blank' : null
							}
						}
					]
				})
				.run();
		} else {
			editor
				.chain()
				.focus()
				.extendMarkRange('link')
				.setLink({
					href,
					target: linkOpenNewTab ? '_blank' : null
				})
				.run();
		}

		showLinkModal = false;
		linkUrl = '';
		linkText = '';
	}

	function removeLink() {
		if (!editor) return;
		editor.chain().focus().unsetLink().run();
		showLinkModal = false;
	}

	// Image helpers
	function openImageModal() {
		imageUrl = '';
		imageAlt = '';
		showImageModal = true;
	}

	function applyImage() {
		if (!editor || !imageUrl) {
			showImageModal = false;
			return;
		}
		editor
			.chain()
			.focus()
			.setImage({
				src: imageUrl,
				alt: imageAlt || undefined
			})
			.run();
		showImageModal = false;
		imageUrl = '';
		imageAlt = '';
	}

	// Document Image Layout & Resize System State
	let paperSheetEl = $state<HTMLElement | null>(null);
	let activeImageEl = $state<HTMLImageElement | null>(null);
	let imageFloatingBarRef = $state<any>(null);
	let activeImagePos = $state<number | null>(null);
	let activeImageLayout = $state<'inline' | 'wrap-left' | 'wrap-right' | 'break' | 'behind' | 'in-front'>('break');
	let activeImageAlign = $state<'left' | 'center' | 'right'>('center');
	let activeImageWidth = $state<string>('');
	let activeImageHeight = $state<string>('');
	let showImageLayoutMenu = $state(false);
	let activeImageMargin = $state<string>('3.2');
	let showImageMarginMenu = $state(false);
	let showImageOptionsMenu = $state(false);
	let replaceImageInputRef = $state<HTMLInputElement | null>(null);

	let imageOverlayRect = $state<{
		top: number;
		left: number;
		width: number;
		height: number;
	} | null>(null);

	function getImageLayoutLabel(layout: string): string {
		switch (layout) {
			case 'inline':
				return i18n.t.annualReports.imageLayoutInline || 'Sebaris';
			case 'wrap-left':
				return i18n.t.annualReports.imageLayoutWrapLeft || 'Gabungkan teks (Kiri)';
			case 'wrap-right':
				return i18n.t.annualReports.imageLayoutWrapRight || 'Gabungkan teks (Kanan)';
			case 'behind':
				return i18n.t.annualReports.imageLayoutBehind || 'Di belakang teks';
			case 'in-front':
				return i18n.t.annualReports.imageLayoutInFront || 'Di depan teks';
			case 'break':
			default:
				return i18n.t.annualReports.imageLayoutBreak || 'Pisahkan teks';
		}
	}

	function updateImageOverlayPosition() {
		const container = paperSheetEl || editorEl;
		if (!activeImageEl || !container) {
			imageOverlayRect = null;
			return;
		}
		const imgRect = activeImageEl.getBoundingClientRect();
		const containerRect = container.getBoundingClientRect();

		imageOverlayRect = {
			top: imgRect.top - containerRect.top,
			left: imgRect.left - containerRect.left,
			width: imgRect.width,
			height: imgRect.height
		};
	}

	function selectImage(img: HTMLImageElement, pos?: number) {
		activeImageEl = img;
		activeImagePos = pos ?? null;
		activeImageLayout = (img.getAttribute('data-layout') as any) || 'break';
		activeImageAlign = (img.getAttribute('data-align') as any) || 'center';
		activeImageWidth = img.getAttribute('width') || img.style.width || `${img.offsetWidth}px`;
		activeImageHeight = img.getAttribute('height') || img.style.height || `${img.offsetHeight}px`;
		showImageLayoutMenu = false;
		updateImageOverlayPosition();
		tick().then(updateImageOverlayPosition);
	}

	function deselectImage() {
		activeImageEl = null;
		activeImagePos = null;
		imageOverlayRect = null;
		showImageLayoutMenu = false;
	}

	function updateActiveImageAttributes(attrs: Record<string, any>) {
		if (!editor || !activeImageEl) return;
		const src = activeImageEl.getAttribute('src');
		if (!src) return;

		// 1. Instantly update live DOM element
		if (attrs.layout !== undefined) {
			activeImageEl.setAttribute('data-layout', attrs.layout);
			activeImageLayout = attrs.layout;
			if (attrs.layout === 'wrap-left') {
				activeImageEl.style.float = 'left';
				activeImageEl.style.clear = 'left';
				activeImageEl.style.display = 'inline-block';
				activeImageEl.style.margin = '8px 16px 8px 0';
			} else if (attrs.layout === 'wrap-right') {
				activeImageEl.style.float = 'right';
				activeImageEl.style.clear = 'right';
				activeImageEl.style.display = 'inline-block';
				activeImageEl.style.margin = '8px 0 8px 16px';
			} else if (attrs.layout === 'inline') {
				activeImageEl.style.float = 'none';
				activeImageEl.style.clear = 'none';
				activeImageEl.style.display = 'inline-block';
				activeImageEl.style.margin = '0 6px';
			} else if (attrs.layout === 'behind') {
				activeImageEl.style.float = 'none';
				activeImageEl.style.clear = 'none';
				activeImageEl.style.display = 'block';
				activeImageEl.style.position = 'relative';
				activeImageEl.style.zIndex = '0';
				activeImageEl.style.opacity = '0.65';
				activeImageEl.style.margin = '1rem auto';
			} else if (attrs.layout === 'in-front') {
				activeImageEl.style.float = 'none';
				activeImageEl.style.clear = 'none';
				activeImageEl.style.display = 'block';
				activeImageEl.style.position = 'relative';
				activeImageEl.style.zIndex = '20';
				activeImageEl.style.opacity = '1';
				activeImageEl.style.margin = '1rem auto';
			} else {
				activeImageEl.style.float = 'none';
				activeImageEl.style.clear = 'both';
				activeImageEl.style.display = 'block';
				activeImageEl.style.margin = '1.5rem auto';
			}
		}

		if (attrs.alignment !== undefined) {
			activeImageEl.setAttribute('data-align', attrs.alignment);
			activeImageAlign = attrs.alignment;
			if (attrs.alignment === 'left') {
				activeImageEl.style.marginLeft = '0';
				activeImageEl.style.marginRight = 'auto';
			} else if (attrs.alignment === 'right') {
				activeImageEl.style.marginLeft = 'auto';
				activeImageEl.style.marginRight = '0';
			} else {
				activeImageEl.style.marginLeft = 'auto';
				activeImageEl.style.marginRight = 'auto';
			}
		}

		if (attrs.width !== undefined) {
			const wVal = typeof attrs.width === 'number' || /^\d+$/.test(String(attrs.width)) ? `${attrs.width}px` : attrs.width;
			activeImageEl.setAttribute('width', String(attrs.width));
			activeImageEl.style.width = wVal;
			activeImageWidth = wVal;
		}

		if (attrs.height !== undefined) {
			if (attrs.height === 'auto') {
				activeImageEl.removeAttribute('height');
				activeImageEl.style.height = 'auto';
			} else {
				const hVal = typeof attrs.height === 'number' || /^\d+$/.test(String(attrs.height)) ? `${attrs.height}px` : attrs.height;
				activeImageEl.setAttribute('height', String(attrs.height));
				activeImageEl.style.height = hVal;
			}
		}

		// 2. Persist to Tiptap / ProseMirror Document State
		let foundPos: number | null = null;
		editor.state.doc.descendants((node, pos) => {
			if (node.type.name === 'image' && node.attrs.src === src) {
				foundPos = pos;
				return false;
			}
		});

		if (foundPos !== null) {
			editor.chain().setNodeSelection(foundPos).updateAttributes('image', attrs).focus().run();
			tick().then(() => {
				updateImageOverlayPosition();
				schedulePagination();
			});
		}
	}

	function setImageLayout(layout: 'inline' | 'wrap-left' | 'wrap-right' | 'break' | 'behind' | 'in-front') {
		activeImageLayout = layout;
		updateActiveImageAttributes({ layout });
		showImageLayoutMenu = false;
		toast.success(`Tata letak gambar: ${getImageLayoutLabel(layout)}`);
	}

	function triggerReplaceImage() {
		replaceImageInputRef?.click();
	}

	function handleImageFileReplace(event: Event) {
		const target = event.target as HTMLInputElement;
		const file = target.files?.[0];
		if (!file || !activeImageEl || !editor) return;

		const reader = new FileReader();
		reader.onload = (e) => {
			const newSrc = e.target?.result as string;
			if (!newSrc) return;
			const oldSrc = activeImageEl?.getAttribute('src');
			activeImageEl?.setAttribute('src', newSrc);

			let foundPos: number | null = null;
			editor?.state.doc.descendants((node, pos) => {
				if (node.type.name === 'image' && node.attrs.src === oldSrc) {
					foundPos = pos;
					return false;
				}
			});

			if (foundPos !== null) {
				editor?.chain().setNodeSelection(foundPos).updateAttributes('image', { src: newSrc }).focus().run();
				tick().then(() => {
					updateImageOverlayPosition();
					schedulePagination();
				});
			}
			toast.success('Gambar berhasil diperbarui');
		};
		reader.readAsDataURL(file);
		target.value = '';
	}

	function setImageMargin(mm: string) {
		activeImageMargin = mm;
		showImageMarginMenu = false;
		if (!activeImageEl) return;
		const px = Math.round(parseFloat(mm) * 3.7795);
		activeImageEl.style.margin = `${px}px`;
		updateActiveImageAttributes({ margin: `${px}px`, 'data-margin-mm': mm });
		toast.success(`Jarak teks: ${mm} mm`);
	}

	function setImageAlignment(alignment: 'left' | 'center' | 'right') {
		activeImageAlign = alignment;
		updateActiveImageAttributes({ alignment });
		toast.success(`Posisi gambar: ${alignment === 'center' ? 'Rata Tengah' : alignment === 'left' ? 'Rata Kiri' : 'Rata Kanan'}`);
	}

	function setImageQuickWidth(percent: number) {
		const widthStr = `${percent}%`;
		activeImageWidth = widthStr;
		updateActiveImageAttributes({ width: widthStr, height: 'auto' });
		toast.success(`Ukuran gambar: ${percent}%`);
	}

	function promptAddCaption() {
		if (!editor || !activeImageEl) return;
		const currentAlt = activeImageEl.getAttribute('alt') || '';
		const input = window.prompt('Masukkan Keterangan / Takarir Gambar (Caption):', currentAlt || 'Gambar: Gedung Kampus');
		if (input !== null && input.trim()) {
			const captionText = input.trim();
			activeImageEl.setAttribute('alt', captionText);
			updateActiveImageAttributes({ alt: captionText, caption: captionText });
			editor.chain().insertContent(`<p class="image-caption text-center text-xs text-slate-500 italic mt-1 select-none font-sans">${escapeHtml(captionText)}</p>`).focus().run();
			toast.success('Takarir gambar berhasil ditambahkan');
		}
	}

	function deleteActiveImage() {
		if (!editor || !activeImageEl) return;
		const src = activeImageEl.getAttribute('src');
		if (!src) return;

		let foundPos: number | null = null;
		editor.state.doc.descendants((node, pos) => {
			if (node.type.name === 'image' && node.attrs.src === src) {
				foundPos = pos;
				return false;
			}
		});

		if (foundPos !== null) {
			editor.chain().setNodeSelection(foundPos).deleteSelection().run();
			deselectImage();
			toast.success('Gambar berhasil dihapus');
			schedulePagination();
		}
	}

	// Image Resizing Drag Handles
	let isResizingImage = false;
	let resizeHandle = '';
	let startMouseX = 0;
	let startMouseY = 0;
	let startWidth = 0;
	let startHeight = 0;
	let aspectRatio = 1;

	function startImageResize(handle: string, e: MouseEvent) {
		e.preventDefault();
		e.stopPropagation();
		if (!activeImageEl) return;
		isResizingImage = true;
		resizeHandle = handle;
		startMouseX = e.clientX;
		startMouseY = e.clientY;
		startWidth = activeImageEl.offsetWidth;
		startHeight = activeImageEl.offsetHeight;
		aspectRatio = startWidth / (startHeight || 1);

		window.addEventListener('mousemove', onImageResizeMove);
		window.addEventListener('mouseup', onImageResizeUp);
	}

	function onImageResizeMove(e: MouseEvent) {
		if (!isResizingImage || !activeImageEl) return;
		const deltaX = e.clientX - startMouseX;
		const deltaY = e.clientY - startMouseY;

		let newWidth = startWidth;
		let newHeight = startHeight;

		if (resizeHandle === 'se') {
			newWidth = Math.max(60, startWidth + deltaX);
			newHeight = Math.round(newWidth / aspectRatio);
		} else if (resizeHandle === 'sw') {
			newWidth = Math.max(60, startWidth - deltaX);
			newHeight = Math.round(newWidth / aspectRatio);
		} else if (resizeHandle === 'ne') {
			newWidth = Math.max(60, startWidth + deltaX);
			newHeight = Math.round(newWidth / aspectRatio);
		} else if (resizeHandle === 'nw') {
			newWidth = Math.max(60, startWidth - deltaX);
			newHeight = Math.round(newWidth / aspectRatio);
		} else if (resizeHandle === 'e') {
			newWidth = Math.max(60, startWidth + deltaX);
		} else if (resizeHandle === 'w') {
			newWidth = Math.max(60, startWidth - deltaX);
		} else if (resizeHandle === 's') {
			newHeight = Math.max(40, startHeight + deltaY);
		} else if (resizeHandle === 'n') {
			newHeight = Math.max(40, startHeight - deltaY);
		}

		activeImageEl.style.width = `${newWidth}px`;
		if (resizeHandle === 's' || resizeHandle === 'n') {
			activeImageEl.style.height = `${newHeight}px`;
		} else {
			activeImageEl.style.height = 'auto';
		}
		activeImageWidth = `${newWidth}px`;
		updateImageOverlayPosition();
	}

	function onImageResizeUp() {
		if (!isResizingImage) return;
		isResizingImage = false;
		window.removeEventListener('mousemove', onImageResizeMove);
		window.removeEventListener('mouseup', onImageResizeUp);

		if (activeImageEl && editor) {
			const widthStr = activeImageEl.style.width || `${activeImageEl.offsetWidth}px`;
			updateActiveImageAttributes({ width: widthStr, height: 'auto' });
		}
	}

	// YouTube helpers
	function openYoutubeModal() {
		youtubeUrl = '';
		showYoutubeModal = true;
	}

	function applyYoutube() {
		const src = youtubeUrl.trim();
		if (!editor || !src) {
			showYoutubeModal = false;
			return;
		}
		editor
			.chain()
			.focus()
			.setYoutubeVideo({
				src,
				width: 640,
				height: 360
			})
			.run();
		showYoutubeModal = false;
		youtubeUrl = '';
	}

	// Table helpers
	function insertTable() {
		if (!editor) return;
		editor
			.chain()
			.focus()
			.insertTable({
				rows: Math.max(1, tableRows),
				cols: Math.max(1, tableCols),
				withHeaderRow: true
			})
			.run();
		showTableModal = false;
	}

	// Academic Footnote System
	interface FootnoteItem {
		id: string;
		num: number;
		text: string;
	}

	let docFootnotes = $state<FootnoteItem[]>([]);

	function syncFootnotesFromEditor() {
		if (!editor || !editor.view) return;
		const refs = editor.view.dom.querySelectorAll('.tiptap-footnote-ref');
		const existingMap = new Map(docFootnotes.map((f) => [f.id, f.text]));
		const items: FootnoteItem[] = [];

		refs.forEach((ref, idx) => {
			const id = ref.getAttribute('data-footnote-id') || `fn-${Date.now()}-${idx}`;
			const num = idx + 1;
			ref.setAttribute('data-footnote-id', id);
			ref.setAttribute('data-footnote-num', String(num));
			ref.textContent = `[${num}]`;
			const text = existingMap.get(id) || ref.getAttribute('data-footnote-text') || '';
			items.push({ id, num, text });
		});

		docFootnotes = items;
	}

	function insertFootnote() {
		if (!editor || isHtmlMode) return;
		const id = `fn-${Date.now()}`;
		const nextNum = docFootnotes.length + 1;
		const html = `<sup class="tiptap-footnote-ref font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer select-none hover:underline px-0.5" data-footnote-id="${id}" data-footnote-num="${nextNum}" data-footnote-text="" title="Catatan Kaki ${nextNum}">[${nextNum}]</sup>&nbsp;`;
		editor.chain().focus().insertContent(html).run();
		tick().then(() => {
			syncFootnotesFromEditor();
			const inputEl = document.getElementById(`footnote-input-${id}`);
			if (inputEl) inputEl.focus();
		});
		toast.success(`Catatan kaki [${nextNum}] berhasil disisipkan`);
	}

	function saveFootnoteText(id: string, text: string) {
		if (!editor || !editor.view) return;
		const ref = editor.view.dom.querySelector(`.tiptap-footnote-ref[data-footnote-id="${id}"]`);
		if (ref) {
			ref.setAttribute('data-footnote-text', text);
			ref.setAttribute('title', text ? `Catatan: ${text}` : `Catatan Kaki`);
			value = editor.getHTML();
		}
	}

	function removeFootnote(id: string) {
		if (!editor || !editor.view) return;
		const ref = editor.view.dom.querySelector(`.tiptap-footnote-ref[data-footnote-id="${id}"]`);
		if (ref) {
			ref.remove();
			value = editor.getHTML();
			syncFootnotesFromEditor();
			toast.success('Catatan kaki dihapus');
		}
	}

	function scrollToFootnoteRef(id: string) {
		if (!editor || !editor.view) return;
		const ref = editor.view.dom.querySelector(`.tiptap-footnote-ref[data-footnote-id="${id}"]`) as HTMLElement;
		if (ref) {
			ref.scrollIntoView({ behavior: 'smooth', block: 'center' });
			ref.classList.add('ring-2', 'ring-indigo-500', 'bg-indigo-100/50', 'dark:bg-indigo-950/50', 'rounded');
			setTimeout(() => ref.classList.remove('ring-2', 'ring-indigo-500', 'bg-indigo-100/50', 'dark:bg-indigo-950/50', 'rounded'), 1600);
		}
	}

	function scrollToFootnoteEntry(id: string) {
		const entry = document.getElementById(`footnote-entry-${id}`);
		if (entry) {
			entry.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
			entry.classList.add('bg-indigo-50', 'dark:bg-indigo-950/40', 'rounded-lg');
			const input = document.getElementById(`footnote-input-${id}`);
			if (input) input.focus();
			setTimeout(() => entry.classList.remove('bg-indigo-50', 'dark:bg-indigo-950/40', 'rounded-lg'), 1600);
		}
	}

	// Comment Collaboration Handler
	function handleTriggerComment() {
		if (!editor || isHtmlMode) return;
		const { from, to } = editor.state.selection;
		let quoted = '';
		if (from !== to) {
			quoted = editor.state.doc.textBetween(from, to, ' ');
			editor.chain().focus().setHighlight({ color: '#fef08a' }).run();
		}
		if (onAddComment) {
			onAddComment(quoted);
		} else {
			toast.info('Buka panel komentar untuk menambahkan catatan review');
		}
	}

	// Color & Highlight helpers
	function applyTextColor(hex: string) {
		if (!editor) return;
		if (!hex) {
			editor.chain().focus().unsetColor().run();
		} else {
			editor.chain().focus().setColor(hex).run();
		}
		showColorPicker = false;
	}

	function applyHighlightColor(hex: string) {
		if (!editor) return;
		if (!hex) {
			editor.chain().focus().unsetHighlight().run();
		} else {
			editor.chain().focus().toggleHighlight({ color: hex }).run();
		}
		showHighlightPicker = false;
	}

	async function checkAiSettings() {
		try {
			const res = await fetch('/api/v1/ai/settings');
			if (res.ok) {
				const data = await res.json();
				if (data.success && data.settings) {
					aiHasKey = data.settings.hasCustomKey || data.settings.hasEnvKey;
					aiMaskedKey = data.settings.maskedKey || (data.settings.hasEnvKey ? '(Terkonfigurasi di Server)' : '');
					if (!aiHasKey) {
						showAiKeyConfig = true;
					}
				}
			}
		} catch (err) {
			console.error('Failed to load AI settings:', err);
		}
	}

	async function saveAiApiKey() {
		if (!aiCustomKeyInput.trim()) {
			toast.error(i18n.locale === 'id' ? 'Masukkan AI Studio API Key Anda.' : 'Enter your AI Studio API Key.');
			return;
		}

		isSavingAiKey = true;
		try {
			const res = await fetch('/api/v1/ai/settings', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ apiKey: aiCustomKeyInput.trim() })
			});

			const data = await res.json();
			if (!res.ok || !data.success) {
				throw new Error(data.error || 'Gagal menyimpan API Key');
			}

			aiHasKey = true;
			aiMaskedKey = `${aiCustomKeyInput.slice(0, 6)}...${aiCustomKeyInput.slice(-4)}`;
			aiCustomKeyInput = '';
			showAiKeyConfig = false;
			toast.success(i18n.locale === 'id' ? 'AI Studio API Key berhasil disimpan!' : 'AI Studio API Key saved successfully!');
		} catch (err: any) {
			toast.error(err.message || 'Gagal menyimpan API Key');
		} finally {
			isSavingAiKey = false;
		}
	}

	function openAiModal() {
		aiResultText = '';
		checkAiSettings();
		const selected = editor?.state.doc.textBetween(
			editor.state.selection.from,
			editor.state.selection.to,
			' '
		)?.trim();

		if (selected) {
			aiPrompt = selected;
			aiSelectedAction = 'fix';
		} else {
			aiPrompt = '';
			aiSelectedAction = 'generate';
		}
		showAiModal = true;
	}

	async function runAiAction() {
		if (!aiPrompt.trim()) {
			toast.error(i18n.locale === 'id' ? 'Teks atau instruksi AI tidak boleh kosong.' : 'AI text or prompt cannot be empty.');
			return;
		}

		isAiLoading = true;
		aiResultText = '';

		let systemPrompt = 'Anda adalah asisten editor teks profesional untuk konten website, blog, dan artikel berita. Format output dalam paragraf atau poin markdown/HTML bersih tanpa pembuka/penutup basa-basi.';
		let userPrompt = aiPrompt;

		if (aiSelectedAction === 'fix') {
			systemPrompt += ' Perbaiki tata bahasa, ejaan (PUEBI/EYD), dan struktur kalimat teks berikut agar mengalir alami, berstandar profesional, dan nyaman dibaca.';
			userPrompt = `Perbaiki teks berikut:\n"${aiPrompt}"`;
		} else if (aiSelectedAction === 'summarize') {
			systemPrompt += ' Buat ringkasan padat dan informatif (1-2 paragraf) dari teks berikut.';
			userPrompt = `Ringkas teks berikut:\n"${aiPrompt}"`;
		} else if (aiSelectedAction === 'expand') {
			systemPrompt += ' Kembangkan dan elaborasikan poin-poin ide berikut menjadi beberapa paragraf penjelasan yang mendalam dan mudah dipahami.';
			userPrompt = `Kembangkan poin berikut:\n"${aiPrompt}"`;
		} else if (aiSelectedAction === 'generate') {
			systemPrompt += ' Tuliskan artikel atau penjelasan lengkap dan berkualitas tinggi berdasarkan topik/instruksi berikut.';
			userPrompt = `Topik/Instruksi:\n"${aiPrompt}"`;
		}

		try {
			const res = await fetch('/api/v1/ai/complete', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					prompt: userPrompt,
					systemPrompt,
					module: 'editor',
					action: aiSelectedAction
				})
			});

			if (!res.ok) {
				const err = await res.json().catch(() => ({ error: 'Gagal menghubungi server AI' }));
				throw new Error(err.error || 'Server AI mengembalikan kesalahan');
			}

			if (!res.body) {
				throw new Error('Tidak ada stream respon dari server');
			}

			const reader = res.body.getReader();
			const decoder = new TextDecoder();

			while (true) {
				const { done, value: chunk } = await reader.read();
				if (done) break;
				aiResultText += decoder.decode(chunk, { stream: true });
			}

			toast.success(i18n.locale === 'id' ? 'Hasil AI siap disisipkan!' : 'AI output ready to insert!');
		} catch (err: any) {
			console.error('AI Error:', err);
			toast.error(err.message || (i18n.locale === 'id' ? 'Gagal memproses AI.' : 'Failed to process AI.'));
		} finally {
			isAiLoading = false;
		}
	}

	function applyAiResult(mode: 'replace' | 'append') {
		if (!editor || !aiResultText) {
			showAiModal = false;
			return;
		}

		// Convert markdown newlines to HTML paragraphs
		const formattedHtml = aiResultText
			.split(/\n\s*\n/)
			.map((p) => `<p>${p.trim().replace(/\n/g, '<br/>')}</p>`)
			.join('');

		if (mode === 'replace') {
			if (editor.state.selection.from !== editor.state.selection.to) {
				editor.chain().focus().deleteSelection().insertContent(formattedHtml).run();
			} else {
				editor.chain().focus().insertContent(formattedHtml).run();
			}
		} else {
			editor.chain().focus().insertContent(formattedHtml).run();
		}

		showAiModal = false;
		aiResultText = '';
		toast.success(i18n.locale === 'id' ? 'Teks AI berhasil disisipkan ke editor!' : 'AI text inserted into editor!');
	}

	async function uploadAndInsertImage(file: File) {
		if (!editor) return;
		isUploadingImage = true;
		toast.info(i18n.locale === 'id' ? 'Sedang mengunggah berkas gambar...' : 'Uploading image file...');
		try {
			const formData = new FormData();
			formData.append('file', file);
			formData.append('category', 'pages');

			const res = await fetch('/api/v1/media/upload', {
				method: 'POST',
				body: formData
			});

			const result = await res.json();
			if (result.success && result.url) {
				editor.chain().focus().setImage({ src: result.url, alt: file.name }).run();
				toast.success(i18n.locale === 'id' ? 'Gambar berhasil disisipkan!' : 'Image inserted successfully!');
			} else {
				toast.error(result.error || (i18n.locale === 'id' ? 'Gagal mengunggah gambar' : 'Failed to upload image'));
			}
		} catch (err: any) {
			toast.error(err.message || (i18n.locale === 'id' ? 'Terjadi kesalahan sistem' : 'System error'));
		} finally {
			isUploadingImage = false;
		}
	}

	function insertCallout(type: 'info' | 'success' | 'warning' | 'danger') {
		if (!editor) return;
		let title = 'Informasi Penting';
		let borderClass = 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200';
		let badgeClass = 'text-blue-700 dark:text-blue-300';
		let icon = 'ℹ️';

		if (type === 'success') {
			title = 'Tips & Rekomendasi';
			borderClass = 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200';
			badgeClass = 'text-emerald-700 dark:text-emerald-300';
			icon = '💡';
		} else if (type === 'warning') {
			title = 'Perhatian & Syarat Berkas';
			borderClass = 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200';
			badgeClass = 'text-amber-700 dark:text-amber-300';
			icon = '⚠️';
		} else if (type === 'danger') {
			title = 'Batas Waktu / Ketentuan Mutlak';
			borderClass = 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200';
			badgeClass = 'text-rose-700 dark:text-rose-300';
			icon = '🔴';
		}

		const html = `<div class="callout callout-${type} my-4 p-4 rounded-2xl border-l-4 ${borderClass} shadow-2xs"><div class="font-bold text-xs uppercase tracking-wider mb-1.5 flex items-center gap-1.5 ${badgeClass}"><span>${icon}</span><span>${title}</span></div><p class="text-xs sm:text-sm leading-relaxed">Tulis rincian catatan atau penjelasan lengkap di sini...</p></div><p></p>`;
		editor.chain().focus().insertContent(html).run();
		showCalloutDropdown = false;
	}
</script>

{#snippet toolbarSnippet()}
	<EditorStandardToolbar
		{editor}
		bind:isHtmlMode
		{formatPainterActive}
		{commentsCount}
		{textColors}
		{highlightColors}
		onCopyFormat={copyFormat}
		onCancelFormatPainter={cancelFormatPainter}
		onApplyTextColor={applyTextColor}
		onApplyHighlightColor={applyHighlightColor}
		onInsertCallout={insertCallout}
		onOpenLinkModal={openLinkModal}
		onOpenImageModal={openImageModal}
		onOpenYoutubeModal={openYoutubeModal}
		onOpenTableModal={() => (showTableModal = true)}
		onOpenInsertHtmlModal={() => {
			insertHtmlSnippet = '';
			showInsertHtmlModal = true;
		}}
		onInsertFootnote={insertFootnote}
		onTriggerComment={handleTriggerComment}
		onOpenAiModal={openAiModal}
		onToggleHtmlMode={toggleHtmlMode}
		onPrettifyHtml={prettifyHtml}
		onCopyHtmlSource={copyHtmlSource}
		onIsActive={isActive}
		onIsTableActive={isTableActive}
	/>
{/snippet}

{#snippet bodySnippet()}
	<!-- Editor Body Area -->
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="relative flex-1 {variant === 'document' ? 'bg-transparent text-slate-900 dark:text-slate-100' : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'} flex flex-col cursor-text"
		style={variant === 'document' ? undefined : `min-height: ${minHeight};`}
		onclick={(e) => {
			if ((e.target === e.currentTarget || e.target === editorEl) && editor && !isHtmlMode) {
				editor.commands.focus('end');
			}
		}}
	>
		{#if isUploadingImage}
			<div class="absolute bottom-4 right-4 z-20 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-xl animate-in fade-in">
				<LoaderCircle class="w-4 h-4 animate-spin" />
				<span>Mengunggah gambar...</span>
			</div>
		{/if}

		<textarea
			id="{name}-raw-html"
			name="{name}-raw-html"
			bind:value={rawHtml}
			oninput={() => {
				lastSyncedValue = rawHtml;
				value = rawHtml;
			}}
			class="w-full flex-1 p-4 font-mono text-xs bg-slate-950 text-emerald-400 dark:bg-slate-950 dark:text-emerald-400 selection:bg-emerald-800 selection:text-white rounded-none border-0 focus:outline-none resize-y leading-relaxed {isHtmlMode ? 'block' : 'hidden'}"
			style="min-height: {minHeight}; tab-size: 2;"
			spellcheck="false"
			autocomplete="off"
			placeholder="<!-- Tulis atau tempel kode HTML lengkap di sini... -->"
		></textarea>

		<div
			bind:this={editorEl}
			class="w-full flex-1 focus:outline-none {variant === 'document' ? 'bg-transparent' : 'overflow-y-auto'} {isHtmlMode ? 'hidden' : 'block'} {formatPainterActive ? 'tiptap-format-painter-active' : ''}"
			style={variant === 'document' ? undefined : `min-height: ${minHeight};`}
		></div>
	</div>
{/snippet}

{#snippet docsToolbarSnippet()}
	<EditorDocumentToolbar
		{editor}
		{isHtmlMode}
		{formatPainterActive}
		{paperSizeConfig}
		{currentOrientation}
		bind:currentZoom
		{currentFontFamily}
		{currentFontSize}
		{commentsCount}
		{textColors}
		{highlightColors}
		{onOpenPageSetup}
		onCopyFormat={copyFormat}
		onCancelFormatPainter={cancelFormatPainter}
		onSetZoom={(z) => (currentZoom = z)}
		onApplyFontSize={applyFontSize}
		onStepFontSize={stepFontSize}
		onApplyFontFamily={applyFontFamily}
		onApplyTextColor={applyTextColor}
		onApplyHighlightColor={applyHighlightColor}
		onOpenLinkModal={openLinkModal}
		onOpenImageModal={openImageModal}
		onOpenTableModal={() => (showTableModal = true)}
		onInsertFootnote={insertFootnote}
		onTriggerComment={handleTriggerComment}
		onOpenAiModal={openAiModal}
		onGetCurrentHeadingLabel={getCurrentHeadingLabel}
		onIsActive={isActive}
		onIsTableActive={isTableActive}
	/>
{/snippet}

{#if variant === 'document'}
	<!-- Document Studio Layout -->
	<div class="w-full flex flex-col flex-1 min-h-0 h-full bg-slate-50/80 dark:bg-slate-950 overflow-hidden">
		<!-- Hidden input for standard HTML form submission -->
		<input type="hidden" {name} {value} id={name} />

		<!-- BARIS 2: Signature Floating Pill Toolbar (Full Width Edge-to-Edge) -->
		<div class="shrink-0 w-full bg-slate-50/95 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-3 py-1 flex items-center justify-between gap-1 overflow-visible relative select-none backdrop-blur-md shadow-2xs z-30">
			<div class="w-full max-w-5xl mx-auto flex items-center justify-start sm:justify-center overflow-visible">
				{@render docsToolbarSnippet()}
			</div>
		</div>

		<!-- BARIS 3: Split Workspace Area (Left: Outline Snippet, Center: Desk + Paper) -->
		<div class="flex flex-1 min-h-0 w-full relative overflow-hidden">
			<!-- Left: Outline Snippet ("Tab dokumen") -->
			{#if outlineSnippet}
				{@render outlineSnippet()}
			{/if}

			<!-- Right/Center: Desk + Ruler + Paper Sheet Canvas -->
			<main class="docs-canvas-scroll flex-1 flex flex-col items-center pt-2 pb-20 px-3 sm:px-6 min-w-0 h-full overflow-y-scroll overflow-x-auto">
				<!-- Contextual Table Sub-Bar (Appears when cursor is inside a table) -->
				{#if isTableActive() && !isHtmlMode}
					<div class="w-full mb-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 p-2 text-xs flex flex-wrap items-center gap-2 transition-all duration-150" style="max-width: {paperWidthPx}px;">
						<span class="font-bold flex items-center gap-1 mr-1 text-[11px] uppercase tracking-wider text-blue-600 dark:text-blue-400">
							<TableProperties class="w-3.5 h-3.5" />
							Tabel:
						</span>
						<button
							type="button"
							onclick={() => editor?.chain().focus().addRowBefore().run()}
							class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition-colors text-xs"
						>
							+ Baris Atas
						</button>
						<button
							type="button"
							onclick={() => editor?.chain().focus().addRowAfter().run()}
							class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition-colors text-xs"
						>
							+ Baris Bawah
						</button>
						<button
							type="button"
							onclick={() => editor?.chain().focus().addColumnBefore().run()}
							class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition-colors text-xs"
						>
							+ Kolom Kiri
						</button>
						<button
							type="button"
							onclick={() => editor?.chain().focus().addColumnAfter().run()}
							class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition-colors text-xs"
						>
							+ Kolom Kanan
						</button>
						<button
							type="button"
							onclick={() => editor?.chain().focus().deleteRow().run()}
							class="px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 transition-colors text-xs"
						>
							Hapus Baris
						</button>
						<button
							type="button"
							onclick={() => editor?.chain().focus().deleteTable().run()}
							class="px-2 py-0.5 rounded-md bg-rose-600 text-white hover:bg-rose-500 font-semibold transition-colors ml-auto flex items-center gap-1 text-xs"
						>
							<Trash class="w-3 h-3" />
							Hapus Tabel
						</button>
					</div>
				{/if}

				<!-- Zoomable Document Stage: Ruler + Physical Paper Canvas -->
				<div
					class="w-full flex flex-col items-center origin-top transition-all duration-150"
					style="max-width: {paperWidthPx}px; zoom: {currentZoom};"
				>
					<!-- Document Ruler -->
					<div class="w-full h-4.5 bg-[#f0f4f9] dark:bg-slate-900 border-t border-x border-slate-300/80 dark:border-slate-700 rounded-t-sm flex items-center justify-between text-[8px] font-mono select-none text-slate-400 relative overflow-hidden">
						<!-- Left Margin Indicator -->
						<div
							class="absolute top-0 flex flex-col items-center cursor-ew-resize z-10 transition-all duration-150"
							style="left: calc({currentMargins.left} * 37.8px);"
							title="Margin Kiri: {currentMargins.left} cm"
						>
							<div class="w-2.5 h-1 bg-blue-600 rounded-2xs"></div>
							<div class="w-0 h-0 border-l-[3.5px] border-l-transparent border-r-[3.5px] border-r-transparent border-t-[5px] border-t-blue-600"></div>
						</div>

						<!-- Ruler centimeter markings -->
						<div class="w-full flex justify-between px-2">
							{#each Array.from({ length: Math.max(10, Math.floor(paperWidthMm / 10) - 2) }, (_, i) => i + 1) as cm}
								<span>{cm}</span>
							{/each}
						</div>

						<!-- Right Margin Indicator -->
						<div
							class="absolute top-0 flex flex-col items-center cursor-ew-resize z-10 transition-all duration-150"
							style="right: calc({currentMargins.right} * 37.8px);"
							title="Margin Kanan: {currentMargins.right} cm"
						>
							<div class="w-0 h-0 border-l-[3.5px] border-l-transparent border-r-[3.5px] border-r-transparent border-t-[5px] border-t-blue-600"></div>
						</div>
					</div>

					<!-- Physical Paper Sheet -->
					<div
						bind:this={paperSheetEl}
						class="w-full shadow-[0_1px_3px_1px_rgba(60,64,67,0.15)] border-b border-x border-slate-200/90 dark:border-slate-800 rounded-b-sm flex flex-col transition-all duration-150 relative {currentPageColor === '#ffffff' ? 'bg-white dark:bg-slate-900' : ''}"
						style="min-height: {pageCount > 1 ? `${pageCount * paperHeightPx + (pageCount - 1) * 24}px` : `${paperHeightPx}px`}; padding-top: {currentMargins.top}cm; padding-bottom: {currentMargins.bottom}cm; padding-left: {currentMargins.left}cm; padding-right: {currentMargins.right}cm; background-color: {currentPageColor !== '#ffffff' ? currentPageColor : ''};"
					>
						<!-- Document Watermark Layer -->
						{#if layoutSettings?.watermarkEnabled}
							<div class="watermark-layer absolute inset-0 pointer-events-none select-none overflow-hidden flex items-center justify-center z-10">
								{#if layoutSettings.watermarkType === 'image' && layoutSettings.watermarkImageUrl}
									<img
										src={layoutSettings.watermarkImageUrl}
										alt="Watermark"
										class="max-w-[70%] max-h-[70%] object-contain pointer-events-none"
										style="opacity: {layoutSettings.watermarkOpacity ?? 0.12}; transform: rotate({layoutSettings.watermarkRotation ?? -45}deg);"
									/>
								{:else}
									<div
										class="font-black uppercase tracking-widest text-center whitespace-nowrap pointer-events-none font-sans"
										style="opacity: {layoutSettings.watermarkOpacity ?? 0.12}; transform: rotate({layoutSettings.watermarkRotation ?? -45}deg); font-size: {layoutSettings.watermarkFontSize ?? 68}px; color: {layoutSettings.watermarkColor ?? '#64748b'};"
									>
										{layoutSettings.watermarkText || 'DRAFT'}
									</div>
								{/if}
							</div>
						{/if}

						{#if headerSnippet}
							{@render headerSnippet()}
						{/if}

						{@render bodySnippet()}

						<!-- Academic Footnotes Area (Separated by Hairline Divider) -->
						{#if docFootnotes.length > 0}
							<div class="mt-8 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs font-serif text-slate-700 dark:text-slate-300 relative z-20">
								<div class="w-32 border-t-2 border-slate-400 dark:border-slate-500 mb-2.5"></div>
								<div class="space-y-1.5">
									{#each docFootnotes as fn, i}
										<div class="flex items-start gap-2 group text-xs transition-colors p-1 rounded" id="footnote-entry-{fn.id}">
											<button
												type="button"
												onclick={() => scrollToFootnoteRef(fn.id)}
												class="font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer pt-0.5 select-none"
												title="Lompat ke teks acuan di atas"
											>
												{i + 1}.
											</button>
											<div class="flex-1 min-w-0">
												<input
													id="footnote-input-{fn.id}"
													type="text"
													bind:value={fn.text}
													oninput={() => saveFootnoteText(fn.id, fn.text)}
													placeholder="Ketik rujukan sitasi, sumber buku, atau catatan kaki..."
													class="w-full bg-transparent border-0 border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-indigo-500 px-0 py-0.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
												/>
											</div>
											<button
												type="button"
												onclick={() => removeFootnote(fn.id)}
												class="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 rounded transition-opacity cursor-pointer"
												title="Hapus Catatan Kaki"
											>
												<Trash class="w-3 h-3" />
											</button>
										</div>
									{/each}
								</div>
							</div>
						{/if}

						{#if footerSnippet}
							<div class="mt-auto">
								{@render footerSnippet()}
							</div>
						{/if}

						<!-- Image Selection & Floating Pill Toolbar Overlay -->
						{#if activeImageEl && imageOverlayRect}
							<div
								class="tiptap-image-overlay absolute pointer-events-none select-none z-30 transition-all duration-75"
								style="top: {imageOverlayRect.top}px; left: {imageOverlayRect.left}px; width: {imageOverlayRect.width}px; height: {imageOverlayRect.height}px;"
							>
								<!-- Blue Selection Box -->
								<div class="absolute inset-0 border-2 border-[#1a73e8] pointer-events-none"></div>

								<!-- 8 Resize Handles (Corner & Edge) -->
								<!-- Top-Left -->
								<div
									role="button"
									tabindex="-1"
									class="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-[#1a73e8] rounded-2xs cursor-nwse-resize pointer-events-auto shadow-2xs hover:scale-110 transition-transform"
									onmousedown={(e) => startImageResize('nw', e)}
									aria-label="Ubah ukuran sudut kiri atas"
								></div>
								<!-- Top-Center -->
								<div
									role="button"
									tabindex="-1"
									class="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-2 border-[#1a73e8] rounded-2xs cursor-ns-resize pointer-events-auto shadow-2xs hover:scale-110 transition-transform"
									onmousedown={(e) => startImageResize('n', e)}
									aria-label="Ubah ukuran atas"
								></div>
								<!-- Top-Right -->
								<div
									role="button"
									tabindex="-1"
									class="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-[#1a73e8] rounded-2xs cursor-nesw-resize pointer-events-auto shadow-2xs hover:scale-110 transition-transform"
									onmousedown={(e) => startImageResize('ne', e)}
									aria-label="Ubah ukuran sudut kanan atas"
								></div>
								<!-- Middle-Left -->
								<div
									role="button"
									tabindex="-1"
									class="absolute top-1/2 -translate-y-1/2 -left-1.5 w-3 h-3 bg-white border-2 border-[#1a73e8] rounded-2xs cursor-ew-resize pointer-events-auto shadow-2xs hover:scale-110 transition-transform"
									onmousedown={(e) => startImageResize('w', e)}
									aria-label="Ubah ukuran sisi kiri"
								></div>
								<!-- Middle-Right -->
								<div
									role="button"
									tabindex="-1"
									class="absolute top-1/2 -translate-y-1/2 -right-1.5 w-3 h-3 bg-white border-2 border-[#1a73e8] rounded-2xs cursor-ew-resize pointer-events-auto shadow-2xs hover:scale-110 transition-transform"
									onmousedown={(e) => startImageResize('e', e)}
									aria-label="Ubah ukuran sisi kanan"
								></div>
								<!-- Bottom-Left -->
								<div
									role="button"
									tabindex="-1"
									class="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-[#1a73e8] rounded-2xs cursor-nesw-resize pointer-events-auto shadow-2xs hover:scale-110 transition-transform"
									onmousedown={(e) => startImageResize('sw', e)}
									aria-label="Ubah ukuran sudut kiri bawah"
								></div>
								<!-- Bottom-Center -->
								<div
									role="button"
									tabindex="-1"
									class="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-2 border-[#1a73e8] rounded-2xs cursor-ns-resize pointer-events-auto shadow-2xs hover:scale-110 transition-transform"
									onmousedown={(e) => startImageResize('s', e)}
									aria-label="Ubah ukuran bawah"
								></div>
								<!-- Bottom-Right -->
								<div
									role="button"
									tabindex="-1"
									class="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-[#1a73e8] rounded-2xs cursor-nwse-resize pointer-events-auto shadow-2xs hover:scale-110 transition-transform"
									onmousedown={(e) => startImageResize('se', e)}
									aria-label="Ubah ukuran sudut kanan bawah"
								></div>

								<!-- Top Rotation Handle Stem -->
								<div class="absolute -top-5 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
									<div class="w-2.5 h-2.5 rounded-full bg-[#1a73e8] border-2 border-white shadow-2xs"></div>
									<div class="w-0.5 h-3 bg-[#1a73e8]"></div>
								</div>

								<!-- Contextual Floating Image Toolbar (Extracted) -->
								<EditorImageFloatingBar
									bind:this={imageFloatingBarRef}
									{activeImageLayout}
									{activeImageMargin}
									onSetLayout={setImageLayout}
									onSetMargin={setImageMargin}
									onSetQuickWidth={setImageQuickWidth}
									onPromptAddCaption={promptAddCaption}
									onDeleteImage={deleteActiveImage}
									onTriggerReplace={() => imageFloatingBarRef?.clickFileInput()}
									onDeselect={deselectImage}
									onFileReplace={handleImageFileReplace}
								/>
							</div>
						{/if}
					</div>
				</div>

				{#if subCanvasSnippet}
					<div class="w-full transition-all duration-150" style="max-width: {paperWidthPx}px;">
						{@render subCanvasSnippet()}
					</div>
				{/if}

				<!-- Document Bottom Status Information -->
				<div class="w-full flex items-center justify-between px-3 py-2 text-[11px] text-slate-400 font-sans transition-all duration-150" style="max-width: {paperWidthPx}px;">
					<div class="flex items-center gap-3 flex-wrap">
						<span class="font-medium text-slate-600 dark:text-slate-300">
							{pageCount} {i18n.t.annualReports.pagesCount || 'Hal'} ({paperSizeConfig.name} • {currentOrientation === 'landscape' ? (i18n.t.annualReports.landscape || 'Lanskap') : (i18n.t.annualReports.portrait || 'Potret')} • Margin {currentMargins.top}×{currentMargins.left} cm)
						</span>
						<span>{wordCount} {i18n.t.annualReports.wordsCount || 'kata'}</span>
						<span>{charCount} {i18n.t.annualReports.charsCount || 'karakter'}</span>
						<span>{i18n.t.annualReports.readTimeEst || 'Est. baca'} ~{readTimeMinutes} {i18n.t.annualReports.minutes || 'menit'}</span>
					</div>
					<span>{i18n.t.annualReports.canvasStatusDoc || 'Bahasa Indonesia (PUEBI) • Kanvas Editor Dokumen'}</span>
				</div>
			</main>
		</div>
	</div>
{:else}
	<!-- Standard Default Boxed Editor (for blog posts, news, pages) -->
	<div class="relative w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden flex flex-col transition-colors">
		<!-- Hidden input for standard HTML form submission -->
		<input type="hidden" {name} {value} id={name} />

		<!-- Sticky Toolbar -->
		<div class="sticky top-0 z-20">
			{@render toolbarSnippet()}
		</div>

		{@render bodySnippet()}

		<!-- Editor Status Bar -->
		<div class="flex items-center justify-between px-4 py-2 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
			<div class="flex items-center gap-4">
				<span><strong>{wordCount}</strong> kata</span>
				<span><strong>{charCount}</strong> karakter</span>
				<span>Est. baca <strong>~{readTimeMinutes} menit</strong></span>
			</div>
			<div class="flex items-center gap-2">
				<span class="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200/50 dark:border-emerald-900/50">
					Editor WYSIWYG (Open Source)
				</span>
			</div>
		</div>
	</div>
{/if}

	<!-- Editor Dialog Modals (Extracted for clean modularity) -->
	<EditorLinkModal
		bind:open={showLinkModal}
		bind:linkUrl
		bind:linkText
		bind:linkOpenNewTab
		isLinkActive={editor?.isActive('link')}
		onApply={applyLink}
		onRemove={removeLink}
	/>

	<EditorImageModal
		bind:open={showImageModal}
		bind:imageUrl
		bind:imageAlt
		onOpenMediaPicker={() => (isMediaPickerOpen = true)}
		onDirectFileUpload={uploadAndInsertImage}
		onApply={applyImage}
	/>

	<EditorYoutubeModal
		bind:open={showYoutubeModal}
		bind:youtubeUrl
		onApply={applyYoutube}
	/>

	<EditorTableModal
		bind:open={showTableModal}
		bind:rows={tableRows}
		bind:cols={tableCols}
		onInsert={insertTable}
	/>

	<EditorAiModal
		bind:open={showAiModal}
		{aiHasKey}
		{aiMaskedKey}
		{isAiLoading}
		onRunAi={async (action, prompt) => {
			aiSelectedAction = action;
			aiPrompt = prompt;
			await runAiAction();
		}}
		onApplyAiResult={applyAiResult}
		onSaveApiKey={async (key) => {
			aiCustomKeyInput = key;
			await saveAiApiKey();
		}}
	/>

	<EditorInsertHtmlModal
		bind:open={showInsertHtmlModal}
		bind:htmlSnippet={insertHtmlSnippet}
		onInsert={applyInsertHtml}
	/>

	<!-- Universal Media Picker for RichTextEditor -->
	<MediaPickerModal
		bind:open={isMediaPickerOpen}
		title="Pilih Gambar untuk Konten Halaman"
		imageOnly={true}
		onselect={(selected) => {
			imageUrl = selected.url;
			if (!imageAlt && (selected.altText || selected.name)) {
				imageAlt = selected.altText || selected.name;
			}
			applyImage();
		}}
	/>

	<!-- Format Painter Active Floating Indicator -->
	{#if formatPainterActive}
		<div class="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150">
			<div class="flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-900/95 dark:bg-slate-800/95 text-white text-xs shadow-2xl backdrop-blur-md border border-slate-700/80">
				<PaintRoller class="w-3.5 h-3.5 text-blue-400 animate-bounce" />
				<span class="font-medium">
					{formatPainterPersistent
						? 'Kuas Format Aktif (Multi-Apply)'
						: 'Kuas Format Aktif: Sorot teks target untuk menyalin gaya'}
				</span>
				<span class="text-[10px] text-slate-400 font-mono">(Esc untuk batal)</span>
				<button
					type="button"
					onclick={cancelFormatPainter}
					class="p-0.5 rounded-full hover:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer ml-1"
					title="Batal Kuas Format (Esc)"
				>
					<X class="w-3.5 h-3.5" />
				</button>
			</div>
		</div>
	{/if}
