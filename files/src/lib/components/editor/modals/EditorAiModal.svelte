<script lang="ts">
	import { Bot, X, KeyRound, ExternalLink, Wand2, LoaderCircle, Check } from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		open?: boolean;
		aiHasKey?: boolean;
		aiMaskedKey?: string;
		isAiLoading?: boolean;
		onRunAi: (action: 'fix' | 'summarize' | 'expand' | 'generate', prompt: string) => Promise<void>;
		onApplyAiResult: (mode: 'replace' | 'append') => void;
		onSaveApiKey: (key: string) => Promise<void>;
	}

	let {
		open = $bindable(false),
		aiHasKey = false,
		aiMaskedKey = '',
		isAiLoading = false,
		onRunAi,
		onApplyAiResult,
		onSaveApiKey
	}: Props = $props();

	let showAiKeyConfig = $state(false);
	let aiCustomKeyInput = $state('');
	let isSavingAiKey = $state(false);
	let aiSelectedAction = $state<'fix' | 'summarize' | 'expand' | 'generate'>('fix');
	let aiPrompt = $state('');
	let aiResultText = $state('');

	async function handleSaveKey() {
		if (!aiCustomKeyInput.trim() || isSavingAiKey) return;
		isSavingAiKey = true;
		try {
			await onSaveApiKey(aiCustomKeyInput.trim());
			aiCustomKeyInput = '';
			showAiKeyConfig = false;
		} finally {
			isSavingAiKey = false;
		}
	}

	async function handleRun() {
		if (isAiLoading || !aiPrompt.trim()) return;
		aiResultText = '';
		await onRunAi(aiSelectedAction, aiPrompt);
	}

	export function setResultText(text: string) {
		aiResultText = text;
	}

	export function appendResultText(chunk: string) {
		aiResultText += chunk;
	}

	export function setInitialPrompt(text: string) {
		aiPrompt = text;
	}
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
		<div class="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4 animate-in zoom-in-95 duration-100">
			<!-- Header -->
			<div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
				<div class="flex items-center gap-2">
					<div class="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
						<Bot class="w-5 h-5" />
					</div>
					<div>
						<h3 class="font-bold text-sm text-slate-900 dark:text-white">AI Writing Assistant</h3>
						<p class="text-[11px] text-slate-500 dark:text-slate-400">Powered by Academic AI Engine</p>
					</div>
				</div>
				<div class="flex items-center gap-1.5">
					<button
						type="button"
						onclick={() => (showAiKeyConfig = !showAiKeyConfig)}
						title="Konfigurasi API Key"
						class="p-1.5 rounded-lg text-xs flex items-center gap-1 border transition-colors cursor-pointer {aiHasKey ? 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800' : 'border-amber-300 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold'}"
					>
						<KeyRound class="w-3.5 h-3.5" />
						<span class="text-[10px]">{aiHasKey ? (i18n.locale === 'id' ? 'Token Aktif' : 'Token Active') : (i18n.locale === 'id' ? 'Atur Token' : 'Set Token')}</span>
					</button>
					<button type="button" onclick={() => (open = false)} class="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer" aria-label="Tutup">
						<X class="w-4 h-4" />
					</button>
				</div>
			</div>

			<!-- Inline API Key Configuration Card -->
			{#if showAiKeyConfig}
				<div class="p-3.5 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/30 space-y-2.5 animate-in fade-in duration-150">
					<div class="flex items-center justify-between text-xs">
						<span class="font-semibold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
							<KeyRound class="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
							AI Studio API Key
						</span>
						<a
							href="https://aistudio.google.com/app/apikey"
							target="_blank"
							rel="noreferrer"
							class="text-[11px] text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 flex items-center gap-1 font-medium underline"
						>
							Dapatkan Kunci Gratis
							<ExternalLink class="w-3 h-3" />
						</a>
					</div>

					<div class="flex gap-2">
						<input
							type="password"
							bind:value={aiCustomKeyInput}
							placeholder={aiMaskedKey ? `Kunci aktif: ${aiMaskedKey}` : 'Tempel API Key (AIzaSy...)'}
							class="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono"
						/>
						<button
							type="button"
							onclick={handleSaveKey}
							disabled={isSavingAiKey || !aiCustomKeyInput.trim()}
							class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
						>
							{isSavingAiKey ? 'Menyimpan...' : 'Simpan'}
						</button>
					</div>
					<p class="text-[11px] text-slate-500 dark:text-slate-400">
						Kunci disimpan aman per organisasi dan siap langsung digunakan tanpa perlu restart server.
					</p>
				</div>
			{/if}

			<!-- AI Action Selector Tabs -->
			<div class="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl text-xs">
				<button
					type="button"
					onclick={() => (aiSelectedAction = 'fix')}
					class="flex-1 py-1.5 px-2 rounded-lg font-medium transition-all cursor-pointer {aiSelectedAction === 'fix' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
				>
					{i18n.locale === 'id' ? 'Perbaiki Ejaan' : 'Fix Grammar'}
				</button>
				<button
					type="button"
					onclick={() => (aiSelectedAction = 'summarize')}
					class="flex-1 py-1.5 px-2 rounded-lg font-medium transition-all cursor-pointer {aiSelectedAction === 'summarize' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
				>
					{i18n.locale === 'id' ? 'Ringkas' : 'Summarize'}
				</button>
				<button
					type="button"
					onclick={() => (aiSelectedAction = 'expand')}
					class="flex-1 py-1.5 px-2 rounded-lg font-medium transition-all cursor-pointer {aiSelectedAction === 'expand' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
				>
					{i18n.locale === 'id' ? 'Kembangkan' : 'Expand'}
				</button>
				<button
					type="button"
					onclick={() => (aiSelectedAction = 'generate')}
					class="flex-1 py-1.5 px-2 rounded-lg font-medium transition-all cursor-pointer {aiSelectedAction === 'generate' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
				>
					{i18n.locale === 'id' ? 'Tulis Baru' : 'Write New'}
				</button>
			</div>

			<!-- Prompt / Source Text Area -->
			<div>
				<label for="ai-prompt-input-field" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
					{aiSelectedAction === 'generate' ? (i18n.locale === 'id' ? 'Topik atau Instruksi Penulisan:' : 'Topic or Writing Instructions:') : (i18n.locale === 'id' ? 'Teks yang Ingin Diproses:' : 'Text to Process:')}
				</label>
				<textarea
					id="ai-prompt-input-field"
					rows="4"
					bind:value={aiPrompt}
					placeholder={aiSelectedAction === 'generate' ? 'Contoh: Tulis pengumuman pembukaan beasiswa prestasi tahun 2026...' : 'Tempel atau ketik teks di sini...'}
					class="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none transition-all"
				></textarea>
			</div>

			<!-- AI Output Preview -->
			{#if aiResultText || isAiLoading}
				<div class="space-y-1.5">
					<div class="flex items-center justify-between">
						<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
							<Wand2 class="w-3.5 h-3.5 text-indigo-500" />
							<span>{i18n.locale === 'id' ? 'Hasil AI:' : 'AI Output:'}</span>
						</span>
						{#if isAiLoading}
							<span class="text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 animate-pulse">
								<LoaderCircle class="w-3 h-3 animate-spin" />
								<span>{i18n.locale === 'id' ? 'Sedang menulis...' : 'Writing...'}</span>
							</span>
						{/if}
					</div>
					<div class="max-h-48 overflow-y-auto p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-sans whitespace-pre-wrap select-text">
						{aiResultText || 'Menunggu respon streaming...'}
					</div>
				</div>
			{/if}

			<!-- Modal Action Buttons -->
			<div class="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
				<button
					type="button"
					onclick={() => (open = false)}
					class="px-3.5 py-1.5 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
				>
					{i18n.locale === 'id' ? 'Tutup' : 'Close'}
				</button>

				<div class="flex items-center gap-2">
					{#if !aiResultText}
						<button
							type="button"
							onclick={handleRun}
							disabled={isAiLoading || !aiPrompt.trim()}
							class="px-4 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
						>
							{#if isAiLoading}
								<LoaderCircle class="w-3.5 h-3.5 animate-spin" />
								<span>{i18n.locale === 'id' ? 'Memproses...' : 'Processing...'}</span>
							{:else}
								<Wand2 class="w-3.5 h-3.5" />
								<span>{i18n.locale === 'id' ? 'Jalankan AI' : 'Run AI'}</span>
							{/if}
						</button>
					{:else}
						<button
							type="button"
							onclick={() => {
								onApplyAiResult('append');
								open = false;
							}}
							class="px-3 py-1.5 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
						>
							{i18n.locale === 'id' ? 'Sisipkan di Akhir' : 'Append to End'}
						</button>
						<button
							type="button"
							onclick={() => {
								onApplyAiResult('replace');
								open = false;
							}}
							class="px-4 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
						>
							<Check class="w-3.5 h-3.5" />
							<span>{i18n.locale === 'id' ? 'Ganti Teks Terpilih' : 'Replace Selected Text'}</span>
						</button>
					{/if}
				</div>
			</div>
		</div>
	</div>
{/if}

