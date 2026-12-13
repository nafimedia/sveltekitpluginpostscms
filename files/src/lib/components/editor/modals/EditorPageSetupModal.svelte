<script lang="ts">
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import { SlidersHorizontal, X, Check } from '@lucide/svelte';
	import type { DocumentLayoutSettings } from '../types';

	interface Props {
		open?: boolean;
		layoutSettings: DocumentLayoutSettings;
		onSaved?: () => void;
	}

	let { open = $bindable(false), layoutSettings = $bindable(), onSaved }: Props = $props();

	let setupPaperSize = $state<'a4' | 'letter' | 'folio' | 'legal' | 'a3'>('a4');
	let setupOrientation = $state<'portrait' | 'landscape'>('portrait');
	let setupMarginTop = $state(2.54);
	let setupMarginBottom = $state(2.54);
	let setupMarginLeft = $state(2.54);
	let setupMarginRight = $state(2.54);
	let setupPageColor = $state('#ffffff');
	let setupSectionZone = $state<'front_matter' | 'main_body' | 'back_matter'>('main_body');
	let setupDifferentFirstPage = $state(true);
	let setupDifferentOddEven = $state(false);

	let setupWatermarkEnabled = $state(false);
	let setupWatermarkType = $state<'text' | 'image'>('text');
	let setupWatermarkText = $state('DRAFT');
	let setupWatermarkColor = $state('#64748b');
	let setupWatermarkOpacity = $state(0.12);
	let setupWatermarkRotation = $state(-45);
	let setupWatermarkFontSize = $state(68);
	let setupWatermarkImageUrl = $state('');

	$effect.pre(() => {
		if (open) {
			setupPaperSize = layoutSettings.paperSize || 'a4';
			setupOrientation = layoutSettings.orientation || 'portrait';
			setupMarginTop = layoutSettings.margins?.top ?? 2.54;
			setupMarginBottom = layoutSettings.margins?.bottom ?? 2.54;
			setupMarginLeft = layoutSettings.margins?.left ?? 2.54;
			setupMarginRight = layoutSettings.margins?.right ?? 2.54;
			setupPageColor = layoutSettings.pageColor || '#ffffff';
			setupSectionZone = layoutSettings.sectionZone || 'main_body';
			setupDifferentFirstPage = layoutSettings.differentFirstPage !== false;
			setupDifferentOddEven = !!layoutSettings.differentOddEven;
			setupWatermarkEnabled = !!layoutSettings.watermarkEnabled;
			setupWatermarkType = layoutSettings.watermarkType || 'text';
			setupWatermarkText = layoutSettings.watermarkText || 'DRAFT';
			setupWatermarkColor = layoutSettings.watermarkColor || '#64748b';
			setupWatermarkOpacity = layoutSettings.watermarkOpacity ?? 0.12;
			setupWatermarkRotation = layoutSettings.watermarkRotation ?? -45;
			setupWatermarkFontSize = layoutSettings.watermarkFontSize ?? 68;
			setupWatermarkImageUrl = layoutSettings.watermarkImageUrl || '';
		}
	});

	function applyMarginPreset(preset: 'normal' | 'narrow' | 'moderate' | 'academic') {
		if (preset === 'normal') {
			setupMarginTop = 2.54;
			setupMarginBottom = 2.54;
			setupMarginLeft = 2.54;
			setupMarginRight = 2.54;
		} else if (preset === 'narrow') {
			setupMarginTop = 1.27;
			setupMarginBottom = 1.27;
			setupMarginLeft = 1.27;
			setupMarginRight = 1.27;
		} else if (preset === 'moderate') {
			setupMarginTop = 2.54;
			setupMarginBottom = 2.54;
			setupMarginLeft = 1.9;
			setupMarginRight = 1.9;
		} else if (preset === 'academic') {
			setupMarginTop = 4.0;
			setupMarginBottom = 3.0;
			setupMarginLeft = 4.0;
			setupMarginRight = 3.0;
		}
	}

	function savePageSetup() {
		layoutSettings.paperSize = setupPaperSize;
		layoutSettings.orientation = setupOrientation;
		layoutSettings.margins = {
			top: Number(setupMarginTop) || 2.54,
			bottom: Number(setupMarginBottom) || 2.54,
			left: Number(setupMarginLeft) || 2.54,
			right: Number(setupMarginRight) || 2.54
		};
		layoutSettings.pageColor = setupPageColor;
		layoutSettings.sectionZone = setupSectionZone;
		layoutSettings.differentFirstPage = setupDifferentFirstPage;
		layoutSettings.differentOddEven = setupDifferentOddEven;
		layoutSettings.watermarkEnabled = setupWatermarkEnabled;
		layoutSettings.watermarkType = setupWatermarkType;
		layoutSettings.watermarkText = setupWatermarkText;
		layoutSettings.watermarkColor = setupWatermarkColor;
		layoutSettings.watermarkOpacity = Number(setupWatermarkOpacity) || 0.12;
		layoutSettings.watermarkRotation = Number(setupWatermarkRotation) || -45;
		layoutSettings.watermarkFontSize = Number(setupWatermarkFontSize) || 68;
		layoutSettings.watermarkImageUrl = setupWatermarkImageUrl;

		if (setupSectionZone === 'front_matter') {
			layoutSettings.pageNumberFormat = 'roman';
		} else if (layoutSettings.pageNumberFormat === 'roman') {
			layoutSettings.pageNumberFormat = 'arabic';
		}

		open = false;
		toast.success(i18n.t.annualReports?.pageSetupSuccess || 'Tata letak halaman berhasil diperbarui');
		onSaved?.();
	}
</script>

{#if open}
	<div class="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
		<div class="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-150">
			<!-- Header -->
			<div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
				<div class="flex items-center gap-2.5">
					<div class="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
						<SlidersHorizontal class="w-4 h-4" />
					</div>
					<div>
						<h3 class="text-sm font-bold text-slate-900 dark:text-white">{i18n.t.annualReports?.pageSetupModalTitle || 'Penataan Halaman'}</h3>
						<p class="text-[11px] text-slate-500 dark:text-slate-400">{i18n.t.annualReports?.pageSetupSubtitle || 'Atur orientasi, margin, ukuran kertas, dan tata letak naskah'}</p>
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

			<div class="space-y-4 overflow-y-auto pr-1 flex-1 py-1">
				<!-- Section 1: Orientasi (Potret vs Lanskap) -->
				<div>
					<span class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">{i18n.t.annualReports?.sheetOrientation || 'Orientasi Halaman'}:</span>
					<div class="grid grid-cols-2 gap-3">
						<button
							type="button"
							onclick={() => (setupOrientation = 'portrait')}
							class="p-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer {setupOrientation === 'portrait' ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'}"
						>
							<div class="w-7 h-9 rounded-sm border-2 {setupOrientation === 'portrait' ? 'border-blue-600 bg-white dark:bg-slate-800' : 'border-slate-400 bg-white dark:bg-slate-800'} flex flex-col justify-between p-1">
								<div class="w-full h-0.5 bg-slate-300 rounded-full"></div>
								<div class="w-2/3 h-0.5 bg-slate-300 rounded-full"></div>
							</div>
							<div class="text-left">
								<div class="text-xs font-bold">{i18n.t.annualReports?.portrait || 'Potret'}</div>
								<div class="text-[10px] text-slate-500 dark:text-slate-400">{i18n.t.annualReports?.portraitDesc || 'Tinggi vertikal standar naskah'}</div>
							</div>
						</button>

						<button
							type="button"
							onclick={() => (setupOrientation = 'landscape')}
							class="p-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer {setupOrientation === 'landscape' ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'}"
						>
							<div class="w-9 h-7 rounded-sm border-2 {setupOrientation === 'landscape' ? 'border-blue-600 bg-white dark:bg-slate-800' : 'border-slate-400 bg-white dark:bg-slate-800'} flex flex-col justify-between p-1">
								<div class="w-full h-0.5 bg-slate-300 rounded-full"></div>
								<div class="w-2/3 h-0.5 bg-slate-300 rounded-full"></div>
							</div>
							<div class="text-left">
								<div class="text-xs font-bold">{i18n.t.annualReports?.landscape || 'Lanskap'}</div>
								<div class="text-[10px] text-slate-500 dark:text-slate-400">{i18n.t.annualReports?.landscapeDesc || 'Lebar horizontal tabel lebar/grafik'}</div>
							</div>
						</button>
					</div>
				</div>

				<!-- Section 2: Ukuran Kertas -->
				<div>
					<label for="setup-paper-size" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">{i18n.t.annualReports?.paperSizeLabel || 'Ukuran Kertas'}:</label>
					<select
						id="setup-paper-size"
						bind:value={setupPaperSize}
						class="w-full py-2 px-3 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 cursor-pointer"
					>
						<option value="a4">{i18n.t.annualReports?.paperA4Desc || 'A4 (21.0 x 29.7 cm)'}</option>
						<option value="folio">{i18n.t.annualReports?.paperFolioDesc || 'Folio / F4 (21.5 x 33.0 cm)'}</option>
						<option value="letter">{i18n.t.annualReports?.paperLetterDesc || 'Letter (21.6 x 27.9 cm)'}</option>
						<option value="legal">{i18n.t.annualReports?.paperLegalDesc || 'Legal (21.6 x 35.6 cm)'}</option>
						<option value="a3">{i18n.t.annualReports?.paperA3Desc || 'A3 (29.7 x 42.0 cm)'}</option>
					</select>
				</div>

				<!-- Section 3: Margin Dokumen (cm) -->
				<div>
					<div class="flex items-center justify-between mb-2">
						<span class="text-xs font-semibold text-slate-700 dark:text-slate-300">{i18n.t.annualReports?.sheetMarginsLabel || 'Margin Halaman (cm)'}:</span>
						<!-- Quick Preset Pills -->
						<div class="flex items-center gap-1">
							<span class="text-[10px] text-slate-400 font-medium mr-1">{i18n.t.annualReports?.presetLabel || 'Preset'}:</span>
							<button
								type="button"
								onclick={() => applyMarginPreset('normal')}
								class="px-2 py-0.5 text-[10px] rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-pointer"
							>
								{i18n.t.annualReports?.marginNormal || 'Standar (2.54)'}
							</button>
							<button
								type="button"
								onclick={() => applyMarginPreset('narrow')}
								class="px-2 py-0.5 text-[10px] rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-pointer"
							>
								{i18n.t.annualReports?.marginNarrow || 'Sempit (1.27)'}
							</button>
							<button
								type="button"
								onclick={() => applyMarginPreset('academic')}
								class="px-2 py-0.5 text-[10px] rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-pointer"
							>
								{i18n.t.annualReports?.marginAcademic || 'Akademik (4-4-3-3)'}
							</button>
						</div>
					</div>

					<div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
						<div>
							<label for="setup-margin-top" class="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">{i18n.t.annualReports?.marginTop || 'Atas (cm)'}</label>
							<input
								id="setup-margin-top"
								type="number"
								step="0.1"
								min="0"
								max="10"
								bind:value={setupMarginTop}
								class="w-full py-1.5 px-2.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
							/>
						</div>
						<div>
							<label for="setup-margin-bottom" class="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">{i18n.t.annualReports?.marginBottom || 'Bawah (cm)'}</label>
							<input
								id="setup-margin-bottom"
								type="number"
								step="0.1"
								min="0"
								max="10"
								bind:value={setupMarginBottom}
								class="w-full py-1.5 px-2.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
							/>
						</div>
						<div>
							<label for="setup-margin-left" class="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">{i18n.t.annualReports?.marginLeft || 'Kiri (cm)'}</label>
							<input
								id="setup-margin-left"
								type="number"
								step="0.1"
								min="0"
								max="10"
								bind:value={setupMarginLeft}
								class="w-full py-1.5 px-2.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
							/>
						</div>
						<div>
							<label for="setup-margin-right" class="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">{i18n.t.annualReports?.marginRight || 'Kanan (cm)'}</label>
							<input
								id="setup-margin-right"
								type="number"
								step="0.1"
								min="0"
								max="10"
								bind:value={setupMarginRight}
								class="w-full py-1.5 px-2.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
							/>
						</div>
					</div>
				</div>

				<!-- Section 4: Warna Dasar Halaman -->
				<div>
					<label for="setup-page-color" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">{i18n.t.annualReports?.pageBgColor || 'Warna Latar Halaman'}:</label>
					<div class="flex items-center gap-3">
						<input
							id="setup-page-color"
							type="color"
							bind:value={setupPageColor}
							class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 cursor-pointer bg-white"
						/>
						<span class="text-xs font-mono text-slate-600 dark:text-slate-400 uppercase">{setupPageColor}</span>
						<div class="flex items-center gap-1.5 ml-auto">
							<button
								type="button"
								onclick={() => (setupPageColor = '#ffffff')}
								class="px-2 py-1 text-[11px] rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
							>
								Putih
							</button>
							<button
								type="button"
								onclick={() => (setupPageColor = '#fdfbf7')}
								class="px-2 py-1 text-[11px] rounded-md border border-amber-200 bg-amber-50/50 hover:bg-amber-100/60 text-amber-800 dark:text-amber-200 cursor-pointer"
							>
								Gading / Ivory
							</button>
						</div>
					</div>
				</div>

				<!-- Section 5: Watermark Dokumen -->
				<div class="pt-2 border-t border-slate-100 dark:border-slate-800">
					<div class="flex items-center justify-between mb-2">
						<div>
							<span class="block text-xs font-semibold text-slate-700 dark:text-slate-300">{i18n.t.annualReports?.watermarkTitle || 'Watermark / Tanda Air'}</span>
							<span class="block text-[10px] text-slate-400">Cap pengaman di belakang teks dokumen</span>
						</div>
						<label class="relative inline-flex items-center cursor-pointer">
							<input
								type="checkbox"
								bind:checked={setupWatermarkEnabled}
								class="sr-only peer"
								aria-label="{i18n.t.annualReports?.watermarkToggleAria || 'Aktifkan watermark'}"
							/>
							<div class="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
						</label>
					</div>

					{#if setupWatermarkEnabled}
						<div class="space-y-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 animate-in fade-in duration-150">
							<div>
								<label for="setup-watermark-text" class="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">{i18n.t.annualReports?.customWatermarkText || 'Teks Watermark'}</label>
								<input
									id="setup-watermark-text"
									type="text"
									bind:value={setupWatermarkText}
									placeholder={i18n.t.annualReports?.watermarkPlaceholder || 'Contoh: DRAFT / RAHASIA'}
									class="w-full py-1.5 px-2.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
								/>
							</div>

							<div class="grid grid-cols-2 gap-3">
								<div>
									<label for="setup-watermark-opacity" class="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">{i18n.t.annualReports?.transparencyLabel || 'Transparansi'}: {Math.round(setupWatermarkOpacity * 100)}%</label>
									<input
										id="setup-watermark-opacity"
										type="range"
										min="0.05"
										max="0.5"
										step="0.01"
										bind:value={setupWatermarkOpacity}
										class="w-full accent-blue-600 cursor-pointer"
									/>
								</div>
								<div>
									<label for="setup-watermark-rotation" class="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">{i18n.t.annualReports?.rotationAngle || 'Kemiringan'}: {setupWatermarkRotation}°</label>
									<input
										id="setup-watermark-rotation"
										type="range"
										min="-90"
										max="90"
										step="5"
										bind:value={setupWatermarkRotation}
										class="w-full accent-blue-600 cursor-pointer"
									/>
								</div>
							</div>
						</div>
					{/if}
				</div>
			</div>

			<!-- Footer Actions -->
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
					onclick={savePageSetup}
					class="px-4 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
				>
					<Check class="w-3.5 h-3.5" />
					<span>{i18n.t.common?.save || 'Terapkan'}</span>
				</button>
			</div>
		</div>
	</div>
{/if}

