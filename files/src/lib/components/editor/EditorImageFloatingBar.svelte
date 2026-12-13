<script lang="ts">
	import { ChevronDown, Check, Quote, Trash, X } from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		activeImageLayout: string;
		activeImageMargin: string;
		onSetLayout: (layout: 'inline' | 'wrap-left' | 'wrap-right' | 'break' | 'behind' | 'in-front') => void;
		onSetMargin: (mm: string) => void;
		onSetQuickWidth: (pct: number) => void;
		onPromptAddCaption: () => void;
		onDeleteImage: () => void;
		onTriggerReplace: () => void;
		onDeselect: () => void;
		onFileReplace: (e: Event) => void;
	}

	let {
		activeImageLayout = 'inline',
		activeImageMargin = '3.2',
		onSetLayout,
		onSetMargin,
		onSetQuickWidth,
		onPromptAddCaption,
		onDeleteImage,
		onTriggerReplace,
		onDeselect,
		onFileReplace
	}: Props = $props();

	let showImageLayoutMenu = $state(false);
	let showImageMarginMenu = $state(false);
	let showImageOptionsMenu = $state(false);
	let fileInputRef = $state<HTMLInputElement | null>(null);

	export function clickFileInput() {
		fileInputRef?.click();
	}
</script>

<!-- Floating Pill Toolbar (Directly under image) -->
<!-- svelte-ignore a11y_interactive_supports_focus -->
<div
	role="toolbar"
	tabindex="-1"
	aria-label="Pengaturan Gambar"
	class="tiptap-image-floating-bar absolute top-full mt-2 left-1/2 -translate-x-1/2 pointer-events-auto flex flex-col items-center z-40 select-none"
	onclick={(e) => e.stopPropagation()}
	onkeydown={(e) => e.stopPropagation()}
>
	<!-- Hidden File Input for Replace Image -->
	<input
		type="file"
		bind:this={fileInputRef}
		accept="image/*"
		class="hidden"
		onchange={onFileReplace}
	/>

	<!-- Main Floating Bar -->
	<div class="flex items-center gap-0.5 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl text-slate-700 dark:text-slate-200 text-xs whitespace-nowrap">
		<!-- 1. Sebaris (Inline with text) -->
		<button
			type="button"
			onclick={() => onSetLayout('inline')}
			class="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer {activeImageLayout === 'inline' ? 'bg-blue-50 dark:bg-blue-950/60 text-[#1a73e8] dark:text-blue-400 font-bold' : 'text-slate-600 dark:text-slate-300'}"
			title={i18n.t.annualReports?.imageLayoutInline || 'Sebaris'}
		>
			<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<rect x="8" y="7" width="8" height="10" rx="1" fill="currentColor" fill-opacity="0.2"/>
				<line x1="2" y1="12" x2="6" y2="12"/>
				<line x1="18" y1="12" x2="22" y2="12"/>
			</svg>
		</button>

		<!-- 2. Gabungkan teks (Wrap text) -->
		<button
			type="button"
			onclick={() => onSetLayout('wrap-left')}
			class="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer {activeImageLayout === 'wrap-left' || activeImageLayout === 'wrap-right' ? 'bg-blue-50 dark:bg-blue-950/60 text-[#1a73e8] dark:text-blue-400 font-bold' : 'text-slate-600 dark:text-slate-300'}"
			title={i18n.t.annualReports?.imageLayoutWrap || 'Gabungkan teks'}
		>
			<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<rect x="3" y="5" width="8" height="8" rx="1" fill="currentColor" fill-opacity="0.2"/>
				<line x1="14" y1="6" x2="21" y2="6"/>
				<line x1="14" y1="10" x2="21" y2="10"/>
				<line x1="3" y1="17" x2="21" y2="17"/>
				<line x1="3" y1="20" x2="17" y2="20"/>
			</svg>
		</button>

		<!-- 3. Pisahkan teks (Break text) -->
		<button
			type="button"
			onclick={() => onSetLayout('break')}
			class="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer {activeImageLayout === 'break' ? 'bg-blue-50 dark:bg-blue-950/60 text-[#1a73e8] dark:text-blue-400 font-bold' : 'text-slate-600 dark:text-slate-300'}"
			title={i18n.t.annualReports?.imageLayoutBreak || 'Pisahkan teks'}
		>
			<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<line x1="3" y1="5" x2="21" y2="5"/>
				<rect x="5" y="9" width="14" height="6" rx="1" fill="currentColor" fill-opacity="0.2"/>
				<line x1="3" y1="19" x2="21" y2="19"/>
			</svg>
		</button>

		<!-- 4. Di belakang teks (Behind text) -->
		<button
			type="button"
			onclick={() => onSetLayout('behind')}
			class="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer {activeImageLayout === 'behind' ? 'bg-blue-50 dark:bg-blue-950/60 text-[#1a73e8] dark:text-blue-400 font-bold' : 'text-slate-600 dark:text-slate-300'}"
			title={i18n.t.annualReports?.imageLayoutBehind || 'Di belakang teks'}
		>
			<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<rect x="5" y="4" width="14" height="16" rx="1.5" stroke-dasharray="2 2" fill="currentColor" fill-opacity="0.15"/>
				<line x1="3" y1="8" x2="21" y2="8"/>
				<line x1="3" y1="12" x2="21" y2="12"/>
				<line x1="3" y1="16" x2="21" y2="16"/>
			</svg>
		</button>

		<!-- 5. Di depan teks (In front of text) -->
		<button
			type="button"
			onclick={() => onSetLayout('in-front')}
			class="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer {activeImageLayout === 'in-front' ? 'bg-blue-50 dark:bg-blue-950/60 text-[#1a73e8] dark:text-blue-400 font-bold' : 'text-slate-600 dark:text-slate-300'}"
			title={i18n.t.annualReports?.imageLayoutInFront || 'Di depan teks'}
		>
			<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<line x1="3" y1="6" x2="21" y2="6"/>
				<line x1="3" y1="11" x2="6" y2="11"/>
				<line x1="18" y1="11" x2="21" y2="11"/>
				<line x1="3" y1="16" x2="6" y2="16"/>
				<line x1="18" y1="16" x2="21" y2="16"/>
				<rect x="7" y="8" width="10" height="12" rx="1.5" fill="currentColor" fill-opacity="0.25" stroke="currentColor"/>
			</svg>
		</button>

		<div class="relative">
			<!-- Dropdown Button for Layout Text List -->
			<button
				type="button"
				onclick={() => (showImageLayoutMenu = !showImageLayoutMenu)}
				class="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
				title={i18n.t.annualReports?.imageLayoutTitle || 'Tata Letak Gambar'}
			>
				<ChevronDown class="w-3 h-3" />
			</button>

			<!-- Popup Menu Vertikal: 5 Pilihan Tata Letak -->
			{#if showImageLayoutMenu}
				<div class="absolute left-0 bottom-full mb-2 w-48 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl z-50 text-xs space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
					<button
						type="button"
						onclick={() => { onSetLayout('inline'); showImageLayoutMenu = false; }}
						class="w-full text-left px-3 py-1.5 rounded-lg flex items-center justify-between transition-colors {activeImageLayout === 'inline' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'}"
					>
						<span class="flex items-center gap-2">
							<span class="text-slate-400">≡</span>
							<span>{i18n.t.annualReports?.imageLayoutInline || 'Sebaris'}</span>
						</span>
						{#if activeImageLayout === 'inline'}
							<Check class="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
						{/if}
					</button>

					<button
						type="button"
						onclick={() => { onSetLayout('wrap-left'); showImageLayoutMenu = false; }}
						class="w-full text-left px-3 py-1.5 rounded-lg flex items-center justify-between transition-colors {activeImageLayout === 'wrap-left' || activeImageLayout === 'wrap-right' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'}"
					>
						<span class="flex items-center gap-2">
							<span class="text-slate-400">◫</span>
							<span>{i18n.t.annualReports?.imageLayoutWrap || 'Gabungkan teks'}</span>
						</span>
						{#if activeImageLayout === 'wrap-left' || activeImageLayout === 'wrap-right'}
							<Check class="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
						{/if}
					</button>

					<button
						type="button"
						onclick={() => { onSetLayout('break'); showImageLayoutMenu = false; }}
						class="w-full text-left px-3 py-1.5 rounded-lg flex items-center justify-between transition-colors {activeImageLayout === 'break' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'}"
					>
						<span class="flex items-center gap-2">
							<span class="text-slate-400">▤</span>
							<span>{i18n.t.annualReports?.imageLayoutBreak || 'Pisahkan teks'}</span>
						</span>
						{#if activeImageLayout === 'break'}
							<Check class="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
						{/if}
					</button>

					<button
						type="button"
						onclick={() => { onSetLayout('behind'); showImageLayoutMenu = false; }}
						class="w-full text-left px-3 py-1.5 rounded-lg flex items-center justify-between transition-colors {activeImageLayout === 'behind' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'}"
					>
						<span class="flex items-center gap-2">
							<span class="text-slate-400">▒</span>
							<span>{i18n.t.annualReports?.imageLayoutBehind || 'Di belakang teks'}</span>
						</span>
						{#if activeImageLayout === 'behind'}
							<Check class="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
						{/if}
					</button>

					<button
						type="button"
						onclick={() => { onSetLayout('in-front'); showImageLayoutMenu = false; }}
						class="w-full text-left px-3 py-1.5 rounded-lg flex items-center justify-between transition-colors {activeImageLayout === 'in-front' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'}"
					>
						<span class="flex items-center gap-2">
							<span class="text-slate-400">▣</span>
							<span>{i18n.t.annualReports?.imageLayoutInFront || 'Di depan teks'}</span>
						</span>
						{#if activeImageLayout === 'in-front'}
							<Check class="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
						{/if}
					</button>
				</div>
			{/if}
		</div>

		<div class="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1"></div>

		<!-- Margin Text Dropdown (3.2 mm) -->
		<div class="relative">
			<button
				type="button"
				onclick={() => (showImageMarginMenu = !showImageMarginMenu)}
				class="flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-sans cursor-pointer"
				title={i18n.t.annualReports?.imageMarginLabel || 'Jarak teks'}
			>
				<span>{activeImageMargin} mm</span>
				<ChevronDown class="w-3 h-3 text-slate-400" />
			</button>

			{#if showImageMarginMenu}
				<div class="absolute left-0 bottom-full mb-2 w-32 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl z-50 text-xs space-y-0.5">
					{#each ['0', '1.6', '3.2', '4.8', '6.4', '10'] as mm}
						<button
							type="button"
							onclick={() => { onSetMargin(mm); showImageMarginMenu = false; }}
							class="w-full text-left px-2.5 py-1 rounded-lg flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 {activeImageMargin === mm ? 'font-bold text-blue-600' : 'text-slate-700 dark:text-slate-300'}"
						>
							<span>{mm} mm</span>
							{#if activeImageMargin === mm}<Check class="w-3 h-3 text-blue-600" />{/if}
						</button>
					{/each}
				</div>
			{/if}
		</div>

		<div class="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1"></div>

		<!-- Ganti Gambar Button -->
		<button
			type="button"
			onclick={onTriggerReplace}
			class="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs cursor-pointer flex items-center gap-1 font-medium"
			title={i18n.t.annualReports?.imageReplaceBtn || 'Ganti gambar'}
		>
			<span>{i18n.t.annualReports?.imageReplaceBtn || 'Ganti gambar'}</span>
		</button>

		<!-- Opsi Gambar (Takarir, Ukuran %, Hapus) -->
		<div class="relative">
			<button
				type="button"
				onclick={() => (showImageOptionsMenu = !showImageOptionsMenu)}
				class="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs cursor-pointer flex items-center gap-1 font-medium"
				title={i18n.t.annualReports?.imageOptionsBtn || 'Opsi gambar'}
			>
				<span>{i18n.t.annualReports?.imageOptionsBtn || 'Opsi gambar'}</span>
				<ChevronDown class="w-3 h-3 text-slate-400" />
			</button>

			{#if showImageOptionsMenu}
				<div class="absolute right-0 bottom-full mb-2 w-48 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl z-50 text-xs space-y-1">
					<div class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800">
						{i18n.t.annualReports?.imageQuickSize || 'Ukuran Cepat'}
					</div>
					<div class="grid grid-cols-4 gap-1 px-1">
						{#each [25, 50, 75, 100] as pct}
							<button
								type="button"
								onclick={() => { onSetQuickWidth(pct); showImageOptionsMenu = false; }}
								class="py-1 text-center rounded hover:bg-slate-100 dark:hover:bg-slate-800 font-mono text-[10px] border border-slate-200 dark:border-slate-700 cursor-pointer"
							>
								{pct}%
							</button>
						{/each}
					</div>

					<div class="pt-1 border-t border-slate-100 dark:border-slate-800 space-y-0.5">
						<button
							type="button"
							onclick={() => { onPromptAddCaption(); showImageOptionsMenu = false; }}
							class="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer"
						>
							<Quote class="w-3.5 h-3.5 text-indigo-500" />
							<span>{i18n.t.annualReports?.imageAddCaption || 'Beri Takarir (Caption)'}</span>
						</button>

						<button
							type="button"
							onclick={() => { onDeleteImage(); showImageOptionsMenu = false; }}
							class="w-full text-left px-2 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-600 flex items-center gap-1.5 cursor-pointer"
						>
							<Trash class="w-3.5 h-3.5" />
							<span>{i18n.t.annualReports?.imageDeleteBtn || 'Hapus Gambar'}</span>
						</button>
					</div>
				</div>
			{/if}
		</div>

		<div class="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-0.5"></div>

		<!-- Close Overlay Button -->
		<button
			type="button"
			onclick={onDeselect}
			class="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 cursor-pointer"
			title={i18n.t.annualReports?.imageFinishSetup || 'Selesai Mengatur Gambar'}
			aria-label="Tutup toolbar gambar"
		>
			<X class="w-3.5 h-3.5" />
		</button>
	</div>
</div>

