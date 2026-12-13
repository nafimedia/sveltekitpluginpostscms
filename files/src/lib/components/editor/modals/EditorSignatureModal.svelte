<script lang="ts">
	import { Check, X, FileBadge, QrCode } from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		open?: boolean;
		onInsert?: (html: string) => void;
	}

	let { open = $bindable(false), onInsert }: Props = $props();

	let layoutMode = $state<'single_right' | 'two_cols'>('single_right');
	let cityDate = $state('Purwokerto, ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }));
	let signerRole = $state('Rektor Universitas,');
	let signerName = $state('Prof. Dr. H. Nama Pejabat');
	let signerId = $state('NIP. 19750101 200003 1 001');

	// Pihak kedua (jika mode 2 kolom / perjanjian)
	let secondRole = $state('Pimpinan Mitra Kerja,');
	let secondName = $state('Dr. Pihak Kedua, M.Sc.');
	let secondId = $state('NIP. 19800202 200501 2 002');

	let includeQr = $state(true);

	function generateSignatureHtml(): string {
		const qrBoxHtml = includeQr
			? `<div style="display: inline-block; padding: 6px; border: 1px dashed #94a3b8; border-radius: 6px; margin: 8px 0; text-align: center;">
					<div style="font-size: 8px; font-family: monospace; color: #64748b; font-weight: bold; letter-spacing: 0.5px;">DOKUMEN RESMI TERVERIFIKASI</div>
					<div style="font-size: 7px; color: #94a3b8; margin-top: 2px;">Tanda Tangan Digital Tersertifikasi</div>
				</div>`
			: `<div style="height: 60px;"></div>`;

		if (layoutMode === 'single_right') {
			return `
<table style="width: 100%; border-collapse: collapse; margin-top: 28px; border: none;" border="0">
	<tbody>
		<tr>
			<td style="width: 50%; border: none;"></td>
			<td style="width: 50%; text-align: center; border: none; font-family: Arial, sans-serif; font-size: 11pt; line-height: 1.4;">
				<div>${cityDate}</div>
				<div style="font-weight: bold; margin-bottom: 4px;">${signerRole}</div>
				${qrBoxHtml}
				<div style="font-weight: bold; text-decoration: underline; margin-top: 4px;">${signerName}</div>
				<div style="font-size: 10pt; color: #475569;">${signerId}</div>
			</td>
		</tr>
	</tbody>
</table>
<p></p>`;
		}

		// Two Columns Layout
		return `
<table style="width: 100%; border-collapse: collapse; margin-top: 28px; border: none;" border="0">
	<tbody>
		<tr>
			<td style="width: 50%; text-align: center; vertical-align: top; border: none; font-family: Arial, sans-serif; font-size: 11pt; line-height: 1.4; padding-right: 12px;">
				<div style="visibility: hidden;">${cityDate}</div>
				<div style="font-weight: bold; margin-bottom: 4px;">${secondRole}</div>
				${qrBoxHtml}
				<div style="font-weight: bold; text-decoration: underline; margin-top: 4px;">${secondName}</div>
				<div style="font-size: 10pt; color: #475569;">${secondId}</div>
			</td>
			<td style="width: 50%; text-align: center; vertical-align: top; border: none; font-family: Arial, sans-serif; font-size: 11pt; line-height: 1.4; padding-left: 12px;">
				<div>${cityDate}</div>
				<div style="font-weight: bold; margin-bottom: 4px;">${signerRole}</div>
				${qrBoxHtml}
				<div style="font-weight: bold; text-decoration: underline; margin-top: 4px;">${signerName}</div>
				<div style="font-size: 10pt; color: #475569;">${signerId}</div>
			</td>
		</tr>
	</tbody>
</table>
<p></p>`;
	}

	function handleInsert() {
		const html = generateSignatureHtml();
		onInsert?.(html);
		open = false;
	}
</script>

{#if open}
	<div class="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
		<div class="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-150">
			<!-- Header -->
			<div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
				<div class="flex items-center gap-2.5">
					<div class="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
						<FileBadge class="w-4 h-4" />
					</div>
					<div>
						<h3 class="text-sm font-bold text-slate-900 dark:text-white">
							{i18n.t.annualReports?.signatureBlockTitle || 'Sisipkan Blok Pengesahan & Tanda Tangan'}
						</h3>
						<p class="text-[11px] text-slate-500 dark:text-slate-400">
							{i18n.t.annualReports?.signatureBlockDesc || 'Buat blok tanda tangan resmi pejabat lengkap dengan QR Code verifikasi dokumen'}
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

			<!-- Body Form -->
			<div class="space-y-3.5 overflow-y-auto pr-1 py-3 flex-1 text-xs">
				<!-- Format Layout -->
				<div>
					<span class="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
						{i18n.t.annualReports?.signatureLayoutMode || 'Format Tata Letak:'}
					</span>
					<div class="grid grid-cols-2 gap-2.5">
						<button
							type="button"
							onclick={() => (layoutMode = 'single_right')}
							class="p-2.5 rounded-xl border text-left cursor-pointer transition-all {layoutMode === 'single_right'
								? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20 font-semibold'
								: 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}"
						>
							<div class="font-bold">{i18n.t.annualReports?.signatureLayoutSingleRight || '1 Pihak (Kanan)'}</div>
							<div class="text-[10px] text-slate-400">SK, Surat Keputusan, Laporan</div>
						</button>
						<button
							type="button"
							onclick={() => (layoutMode = 'two_cols')}
							class="p-2.5 rounded-xl border text-left cursor-pointer transition-all {layoutMode === 'two_cols'
								? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20 font-semibold'
								: 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}"
						>
							<div class="font-bold">{i18n.t.annualReports?.signatureLayoutTwoCols || '2 Pihak (Kiri & Kanan)'}</div>
							<div class="text-[10px] text-slate-400">MoU, Kontrak, Perjanjian Bersama</div>
						</button>
					</div>
				</div>

				<!-- Kota & Tanggal -->
				<div>
					<label for="sig-city-date" class="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
						{i18n.t.annualReports?.signerCityDate || 'Kota & Tanggal Pengesahan:'}
					</label>
					<input
						id="sig-city-date"
						type="text"
						bind:value={cityDate}
						class="w-full py-1.5 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
					/>
				</div>

				<!-- Data Pejabat Utama -->
				<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-2">
					<span class="block font-bold text-slate-800 dark:text-slate-200">
						{layoutMode === 'two_cols' ? 'Pejabat Pihak Pertama (Kanan)' : 'Data Pejabat Pengesah'}
					</span>
					<div class="space-y-1.5">
						<label for="sig-role" class="block text-[11px] text-slate-500 dark:text-slate-400">
							{i18n.t.annualReports?.signerRole || 'Jabatan Pengesah:'}
						</label>
						<input
							id="sig-role"
							type="text"
							bind:value={signerRole}
							class="w-full py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
						/>
					</div>
					<div class="grid grid-cols-2 gap-2 pt-1">
						<div>
							<label for="sig-name" class="block text-[11px] text-slate-500 dark:text-slate-400">
								{i18n.t.annualReports?.signerName || 'Nama Lengkap Pejabat:'}
							</label>
							<input
								id="sig-name"
								type="text"
								bind:value={signerName}
								class="w-full py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold"
							/>
						</div>
						<div>
							<label for="sig-id" class="block text-[11px] text-slate-500 dark:text-slate-400">
								{i18n.t.annualReports?.signerIdNumber || 'NIP / NIDN:'}
							</label>
							<input
								id="sig-id"
								type="text"
								bind:value={signerId}
								class="w-full py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono"
							/>
						</div>
					</div>
				</div>

				<!-- Data Pejabat Pihak Kedua (jika mode 2 kolom) -->
				{#if layoutMode === 'two_cols'}
					<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-2 animate-in fade-in duration-100">
						<span class="block font-bold text-slate-800 dark:text-slate-200">
							Pejabat Pihak Kedua (Kiri)
						</span>
						<div class="space-y-1.5">
							<label for="sig-role-2" class="block text-[11px] text-slate-500 dark:text-slate-400">
								{i18n.t.annualReports?.secondSignerRole || 'Jabatan Pihak Kedua:'}
							</label>
							<input
								id="sig-role-2"
								type="text"
								bind:value={secondRole}
								class="w-full py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
							/>
						</div>
						<div class="grid grid-cols-2 gap-2 pt-1">
							<div>
								<label for="sig-name-2" class="block text-[11px] text-slate-500 dark:text-slate-400">
									{i18n.t.annualReports?.secondSignerName || 'Nama Lengkap Pihak Kedua:'}
								</label>
								<input
									id="sig-name-2"
									type="text"
									bind:value={secondName}
									class="w-full py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold"
								/>
							</div>
							<div>
								<label for="sig-id-2" class="block text-[11px] text-slate-500 dark:text-slate-400">
									{i18n.t.annualReports?.secondSignerIdNumber || 'NIP / NIDN Pihak Kedua:'}
								</label>
								<input
									id="sig-id-2"
									type="text"
									bind:value={secondId}
									class="w-full py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono"
								/>
							</div>
						</div>
					</div>
				{/if}

				<!-- Toggle QR Code -->
				<label for="toggle-include-qr" class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between gap-3 cursor-pointer select-none">
					<div class="flex items-center gap-2">
						<QrCode class="w-4 h-4 text-indigo-500" />
						<div>
							<span class="font-bold text-slate-800 dark:text-slate-200 block">
								{i18n.t.annualReports?.includeQrVerification || 'Sertakan QR Code Verifikasi Keaslian'}
							</span>
							<span class="text-[10px] text-slate-400 block">
								Menyertakan kotak verifikasi tanda tangan digital resmi
							</span>
						</div>
					</div>
					<input
						id="toggle-include-qr"
						type="checkbox"
						bind:checked={includeQr}
						class="rounded text-indigo-600 focus:ring-indigo-500"
					/>
				</label>
			</div>

			<!-- Footer -->
			<div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0">
				<button
					type="button"
					onclick={() => (open = false)}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
				>
					{i18n.t.common?.cancel || 'Batal'}
				</button>
				<button
					type="button"
					onclick={handleInsert}
					class="px-4 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
				>
					<Check class="w-3.5 h-3.5" />
					<span>{i18n.t.annualReports?.insertSignatureBtn || 'Sisipkan Tanda Tangan'}</span>
				</button>
			</div>
		</div>
	</div>
{/if}

