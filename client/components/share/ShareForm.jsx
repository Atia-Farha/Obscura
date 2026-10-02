'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useSWRConfig } from 'swr';
import { toast } from 'sonner';
import { Check, CheckCircle2, Clock, CloudUpload, Copy, ExternalLink, Hash, Infinity as InfinityIcon, Loader2, Lock, RotateCcw, ShieldCheck, Zap } from 'lucide-react';
import FileDropzone from './FileDropzone';
import { Card, CardHeader } from '../ui/Card';
import { labelClass, fieldClass } from '../../lib/fieldClasses';
import { formatBytes, formatDuration } from '../../lib/format';
import { generateCEK, encodeCEK } from '../../lib/crypto/keys.js';
import { createPipeline } from '../../lib/pipeline/client.js';
import { initiateShare, completeShare } from '../../lib/shares.js';
import api from '../../lib/api.js';
import { MAX_UPLOAD_BYTES as MAX_TOTAL_BYTES } from '../../lib/limits';

const MAX_DURATION_MIN = 12 * 60;

const USE_MODES = [
	{
		id: 'unlimited',
		label: 'Unlimited',
		description: 'Open as many times as you want',
		icon: InfinityIcon,
	},
	{
		id: 'limited',
		label: 'Limited',
		description: 'Set a maximum number of opens',
		icon: Hash,
	},
];

export default function ShareForm() {
	const [files, setFiles] = useState([]);

	const [phase, setPhase] = useState('idle');
	const [progress, setProgress] = useState({ bytesProcessed: 0, totalBytes: 0 });
	const [uploadProgress, setUploadProgress] = useState({ uploadedParts: 0, totalParts: 0 });
	const [encryptedSummary, setEncryptedSummary] = useState({ objectSize: 0, partCount: 0 });
	const [shareUrl, setShareUrl] = useState('');
	const [copied, setCopied] = useState(false);

	const partsRef = useRef([]);
	const objectSizeRef = useRef(0);
	const pipelineRef = useRef(null);
	const shareIdRef = useRef(null);
	const abortedRef = useRef(false);
	const abortControllerRef = useRef(null);
	const progressRafRef = useRef(null);
	const pendingProgressRef = useRef(null);

	const { register, control, getValues, setValue, handleSubmit, formState } = useForm({
		defaultValues: {
			useMode: 'unlimited',
			uses: 1,
			hours: 0,
			minutes: 10,
		},
		mode: 'onChange',
	});

	const { errors } = formState;

	const { mutate: globalMutate } = useSWRConfig();
	const useMode = useWatch({ control, name: 'useMode' });
	const hoursVal = useWatch({ control, name: 'hours' });
	const minutesVal = useWatch({ control, name: 'minutes' });
	const usesVal = useWatch({ control, name: 'uses' });

	const totalBytes = useMemo(() => files.reduce((sum, f) => sum + (f.size || 0), 0), [files]);
	const overLimit = totalBytes > MAX_TOTAL_BYTES;
	const totalMinutes = Number(hoursVal) * 60 + Number(minutesVal);
	const durationValid = totalMinutes > 0 && totalMinutes <= MAX_DURATION_MIN;
	const usesValid = useMode !== 'limited' || (Number.isFinite(Number(usesVal)) && Number(usesVal) >= 1);
	const canSubmit = files.length > 0 && !overLimit && durationValid && usesValid && Object.keys(errors).length === 0 && phase === 'idle';

	const progressPercent = progress.totalBytes > 0 ? Math.min(100, Math.round((progress.bytesProcessed / progress.totalBytes) * 100)) : 0;

	useEffect(() => {
		return () => {
			pipelineRef.current?.destroy();
			if (progressRafRef.current != null) cancelAnimationFrame(progressRafRef.current);
		};
	}, []);

	const flushProgress = () => {
		progressRafRef.current = null;
		if (pendingProgressRef.current) {
			setProgress(pendingProgressRef.current);
			pendingProgressRef.current = null;
		}
	};

	const scheduleProgressFlush = (next) => {
		pendingProgressRef.current = next;
		if (progressRafRef.current == null) {
			progressRafRef.current = requestAnimationFrame(flushProgress);
		}
	};

	const resetToIdle = () => {
		pipelineRef.current?.destroy();
		pipelineRef.current = null;
		abortControllerRef.current?.abort();
		abortControllerRef.current = null;
		partsRef.current = [];
		objectSizeRef.current = 0;
		shareIdRef.current = null;
		abortedRef.current = false;
		setEncryptedSummary({ objectSize: 0, partCount: 0 });
		setShareUrl('');
		setCopied(false);
		setPhase('idle');
		setProgress({ bytesProcessed: 0, totalBytes: 0 });
		setUploadProgress({ uploadedParts: 0, totalParts: 0 });
	};

	const handleAddFiles = (newFiles) => {
		if (phase !== 'idle') {
			toast.error("Files can't be changed while a share is in progress.");
			return;
		}
		setFiles((prev) => [...prev, ...newFiles]);
	};

	const handleRemoveFile = (id) => {
		if (phase !== 'idle') {
			toast.error("Files can't be changed while a share is in progress.");
			return;
		}
		setFiles((prev) => prev.filter((f) => f.id !== id));
	};

	const handleGenerate = async () => {
		if (files.length === 0) {
			toast.error('Add at least one file before generating a link.');
			return;
		}
		if (overLimit) {
			toast.error(`Files exceed ${formatBytes(MAX_TOTAL_BYTES)} limit (currently ${formatBytes(totalBytes)}).`);
			return;
		}

		setPhase('preparing');
		partsRef.current = [];
		objectSizeRef.current = 0;
		setEncryptedSummary({ objectSize: 0, partCount: 0 });

		let cekBytes;
		try {
			cekBytes = await generateCEK();
		} catch {
			toast.error('Failed to initialise encryption. Please reload and try again.');
			setPhase('error');
			return;
		}

		setPhase('encrypting');
		setProgress({ bytesProcessed: 0, totalBytes });

		const pipeline = createPipeline({
			onProgress(bytesProcessed, total) {
				scheduleProgressFlush({ bytesProcessed, totalBytes: total });
			},

			onPart(partNumber, blob, isFinal) {
				partsRef.current.push({ partNumber, blob, isFinal });
			},

			async onDone({ partCount, objectSize }) {
				if (abortedRef.current) return;

				objectSizeRef.current = objectSize;
				setEncryptedSummary({ objectSize, partCount });
				setProgress({ bytesProcessed: objectSize, totalBytes: objectSize });

				setPhase('uploading');
				setUploadProgress({ uploadedParts: 0, totalParts: partCount });

				abortControllerRef.current = new AbortController();

				let shareId, partUrls;
				try {
					const { hours, minutes, uses } = getValues();
					const expiryHours = (Number(hours) * 60 + Number(minutes)) / 60;
					const result = await initiateShare({
						fileCount: files.length,
						expectedSize: objectSize,
						expiryHours,
						maxUses: useMode === 'limited' ? Number(uses) : null,
					});
					shareId = result.shareId;
					partUrls = result.partUrls;
					shareIdRef.current = shareId;
				} catch (err) {
					if (abortedRef.current) return;
					toast.error(`Could not register share: ${err.message}`);
					pipelineRef.current?.destroy();
					pipelineRef.current = null;
					setPhase('error');
					return;
				}

				const collectedParts = partsRef.current;
				const etags = [];

				for (let i = 0; i < collectedParts.length; i++) {
					if (abortedRef.current) return;

					const { partNumber, blob } = collectedParts[i];
					const url = partUrls[i];

					if (!url) {
						toast.error(`Missing presigned URL for part ${partNumber}.`);
						setPhase('error');
						return;
					}

					let etag = null;
					for (let attempt = 0; attempt < 3; attempt++) {
						try {
							const res = await fetch(url, {
								method: 'PUT',
								body: blob,
								headers: { 'Content-Type': 'application/octet-stream' },
								signal: abortControllerRef.current?.signal,
							});
							if (!res.ok) throw new Error(`HTTP ${res.status}`);
							etag = res.headers.get('ETag') ?? res.headers.get('etag');
							break;
						} catch (err) {
							if (err?.name === 'AbortError') return;
							if (attempt === 2) {
								if (!abortedRef.current) {
									toast.error(`Upload failed on part ${partNumber}: ${err.message}`);
									setPhase('error');
								}
								return;
							}
							await new Promise((r) => setTimeout(r, 1000 * 3 ** attempt));
						}
					}

					etags.push({ PartNumber: partNumber, ETag: etag ?? '' });
					setUploadProgress({ uploadedParts: i + 1, totalParts: partCount });
				}

				if (abortedRef.current) return;

				setPhase('finalizing');
				try {
					await completeShare(shareId, { parts: etags, objectSize });
				} catch (err) {
					if (abortedRef.current) return;
					toast.error(`Could not finalise upload: ${err.message}`);
					setPhase('error');
					return;
				}

				const appBase = process.env.NEXT_PUBLIC_APP_URL ?? window.location.origin;
				const link = `${appBase}/s/${shareId}#${await encodeCEK(cekBytes)}`;
				setShareUrl(link);
				setPhase('ready');
				globalMutate('/api/v1/shares?limit=50');
				toast.success('Share link created!');
			},

			onError(message) {
				if (abortedRef.current) return;
				toast.error(`Encryption failed: ${message}`);
				setPhase('error');
				pipelineRef.current = null;
			},
		});

		pipelineRef.current = pipeline;
		const rawFiles = files.map((entry) => entry.file);
		pipeline.start(rawFiles, cekBytes);
	};

	const handleAbort = async () => {
		abortedRef.current = true;
		pipelineRef.current?.abort();
		abortControllerRef.current?.abort();

		if (shareIdRef.current) {
			try {
				await api.post(`/api/v1/shares/${shareIdRef.current}/abort`);
			} catch (err) {
				console.warn('[ShareForm] abort request failed', err);
			}
		}
		resetToIdle();
		toast.info('Upload cancelled.');
	};

	const handleReset = () => {
		resetToIdle();
		setFiles([]);
	};

	const usesSummary = useMode === 'unlimited' ? 'Unlimited' : `${usesVal} use${Number(usesVal) === 1 ? '' : 's'}`;
	const isBusy = phase === 'preparing' || phase === 'encrypting' || phase === 'uploading' || phase === 'finalizing';

	const handleCopyLink = async () => {
		try {
			await navigator.clipboard.writeText(shareUrl);
			setCopied(true);
			toast.success('Link copied to clipboard!');
			setTimeout(() => setCopied(false), 2500);
		} catch {
			toast.error('Could not copy — please copy the link manually.');
		}
	};

	return (
		<div className="space-y-6">
			<Card className="p-5 sm:p-7">
				<div className="mb-6">
					<CardHeader
						eyebrow="Step 1"
						title="Select files"
						description={`Drop one or more files. Encrypted before upload, max ${formatBytes(MAX_TOTAL_BYTES)} total.`}
						action={
							files.length > 0 &&
							!isBusy && (
								<button
									type="button"
									onClick={() => {
										setFiles([]);
										resetToIdle();
									}}
									className="shrink-0 text-[11px] font-medium text-secondary underline-offset-4 transition-colors hover:text-primary hover:underline">
									Clear
								</button>
							)
						}
					/>
				</div>

				<FileDropzone files={files} onAdd={handleAddFiles} onRemove={handleRemoveFile} maxBytes={MAX_TOTAL_BYTES} disabled={isBusy} />
			</Card>

			<Card className="p-5 sm:p-7">
				<div className="mb-6">
					<CardHeader eyebrow="Step 2" title="Link options" description="Configure how the link behaves once shared." />
				</div>

				<div className="space-y-3">
					<label className={labelClass}>Allowed uses</label>

					<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
						{USE_MODES.map((mode) => {
							const isActive = useMode === mode.id;
							const Icon = mode.icon;

							return (
								<button key={mode.id} type="button" onClick={() => setValue('useMode', mode.id)} disabled={isBusy} aria-pressed={isActive} className={`group relative flex flex-col items-start gap-1.5 overflow-hidden rounded-xl border px-4 py-3.5 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${isActive ? 'border-tertiary/60 bg-tertiary/8 shadow-[0_0_0_1px_rgba(242,174,112,0.15),0_0_24px_rgba(242,174,112,0.08)]' : 'border-quaternary/70 bg-quaternary/15 hover:border-quaternary hover:bg-quaternary/25'}`}>
									{isActive && (
										<span aria-hidden="true" className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-tertiary text-background">
											<Check size={10} strokeWidth={3} />
										</span>
									)}

									<div className="flex items-center gap-2">
										<Icon size={15} strokeWidth={1.75} className={isActive ? 'text-tertiary' : 'text-secondary group-hover:text-primary'} />
										<span className="text-[13px] font-semibold tracking-tight text-primary">{mode.label}</span>
									</div>

									<p className="text-[11px] leading-relaxed text-secondary">{mode.description}</p>
								</button>
							);
						})}
					</div>

					{useMode === 'limited' && (
						<div className="mt-2 w-full animate-in fade-in slide-in-from-top-1 duration-200">
							<label htmlFor="uses-input" className={labelClass}>
								Max opens
							</label>

							<input id="uses-input" type="number" min={1} max={9999} disabled={isBusy} className={fieldClass(errors.uses)} {...register('uses', { required: 'Required.', min: { value: 1, message: 'Minimum 1.' }, max: { value: 9999, message: 'Maximum 9999.' }, valueAsNumber: true })} />

							{errors.uses && <p className="mt-1.5 text-[11px] text-red-400">{errors.uses.message}</p>}
						</div>
					)}
				</div>

				<div className="my-7 h-px bg-gradient-to-r from-transparent via-quaternary to-transparent" />

				<div className="space-y-3">
					<div className="flex items-center justify-between">
						<label className={labelClass}>Expiration</label>
						<span className="text-[10.5px] uppercase tracking-[0.14em] text-secondary/70">max 12 hours</span>
					</div>

					<div className="grid grid-cols-2 gap-3">
						<div>
							<div className="relative">
								<input id="hours-input" type="number" min={0} max={12} disabled={isBusy} className={`${fieldClass(errors.hours)} pr-9`} {...register('hours', { required: 'Required.', min: { value: 0, message: 'Minimum 0.' }, max: { value: 12, message: 'Maximum 12.' }, valueAsNumber: true })} />
								<span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-secondary">h</span>
							</div>
							{errors.hours && <p className="mt-1.5 text-[11px] text-red-400">{errors.hours.message}</p>}
						</div>

						<div>
							<div className="relative">
								<input id="minutes-input" type="number" min={0} max={59} disabled={isBusy} className={`${fieldClass(errors.minutes)} pr-9`} {...register('minutes', { required: 'Required.', min: { value: 0, message: 'Minimum 0.' }, max: { value: 59, message: 'Maximum 59.' }, valueAsNumber: true })} />
								<span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-secondary">m</span>
							</div>
							{errors.minutes && <p className="mt-1.5 text-[11px] text-red-400">{errors.minutes.message}</p>}
						</div>
					</div>

					<div className="mt-1 flex items-center gap-2 text-[12px] text-secondary">
						<Clock size={12} className="text-tertiary" strokeWidth={2} />
						<span>
							Link expires in <span className="font-semibold text-primary">{formatDuration(Number(hoursVal), Number(minutesVal))}</span>
						</span>
					</div>
				</div>
			</Card>

			{phase === 'idle' && (
				<div className="pt-1">
					<button type="button" onClick={() => handleSubmit(handleGenerate)()} disabled={!canSubmit} className={`group flex h-11 w-full items-center justify-center gap-2 rounded-lg px-6 font-semibold transition-all duration-200 ${canSubmit ? 'bg-tertiary text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98]' : 'bg-tertiary/40 text-background/80 disabled:cursor-not-allowed'}`}>
						<Lock className="size-4 transition-transform group-hover:scale-110" />
						Encrypt &amp; Upload
					</button>
				</div>
			)}

			{phase === 'preparing' && (
				<Card className="p-5 sm:p-6">
					<div className="flex items-center gap-4">
						<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-tertiary/30 bg-tertiary/10">
							<Loader2 size={18} className="animate-spin text-tertiary" />
						</div>
						<div>
							<p className="text-[13px] font-semibold text-primary">Initialising encryption…</p>
							<p className="mt-0.5 text-[11px] text-secondary">Loading libsodium and generating your key</p>
						</div>
					</div>
				</Card>
			)}

			{phase === 'encrypting' && (
				<Card className="p-5 sm:p-6">
					<div className="mb-4 flex items-center justify-between">
						<div className="flex items-center gap-3">
							<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-tertiary/30 bg-tertiary/10">
								<Zap size={18} className="text-tertiary" />
							</div>
							<div>
								<p className="text-[13px] font-semibold text-primary">Encrypting files…</p>
								<p className="mt-0.5 text-[11px] text-secondary">
									{formatBytes(progress.bytesProcessed)} of {formatBytes(progress.totalBytes)}
								</p>
							</div>
						</div>
						<button type="button" onClick={handleAbort} className="shrink-0 rounded-lg border border-quaternary bg-quaternary/30 px-3 py-1.5 text-[11px] font-medium text-secondary transition-colors hover:bg-quaternary/60 hover:text-primary">
							Cancel
						</button>
					</div>

					<div className="space-y-1.5">
						<div className="flex items-center justify-between text-[11px]">
							<span className="text-secondary">ZIP → Encrypt → Buffer</span>
							<span className="font-semibold text-primary">{progressPercent}%</span>
						</div>
						<div className="h-1.5 w-full overflow-hidden rounded-full bg-quaternary/60">
							<div className="h-full rounded-full bg-gradient-to-r from-tertiary to-tertiary/70 transition-all duration-300" style={{ width: `${progressPercent}%` }} />
						</div>
					</div>
				</Card>
			)}

			{phase === 'uploading' && (
				<Card className="p-5 sm:p-6">
					<div className="mb-4 flex items-center justify-between">
						<div className="flex items-center gap-3">
							<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-tertiary/30 bg-tertiary/10">
								<CloudUpload size={18} className="text-tertiary" />
							</div>
							<div>
								<p className="text-[13px] font-semibold text-primary">Uploading to secure storage…</p>
								<p className="mt-0.5 text-[11px] text-secondary">
									Part {uploadProgress.uploadedParts} of {uploadProgress.totalParts}
								</p>
							</div>
						</div>
						<button type="button" onClick={handleAbort} className="shrink-0 rounded-lg border border-quaternary bg-quaternary/30 px-3 py-1.5 text-[11px] font-medium text-secondary transition-colors hover:bg-quaternary/60 hover:text-primary">
							Cancel
						</button>
					</div>

					{uploadProgress.totalParts > 0 && (
						<div className="space-y-1.5">
							<div className="flex items-center justify-between text-[11px]">
								<span className="text-secondary">Uploading parts</span>
								<span className="font-semibold text-primary">{Math.round((uploadProgress.uploadedParts / uploadProgress.totalParts) * 100)}%</span>
							</div>
							<div className="h-1.5 w-full overflow-hidden rounded-full bg-quaternary/60">
								<div className="h-full rounded-full bg-gradient-to-r from-tertiary to-tertiary/70 transition-all duration-300" style={{ width: `${Math.round((uploadProgress.uploadedParts / uploadProgress.totalParts) * 100)}%` }} />
							</div>
						</div>
					)}
				</Card>
			)}

			{phase === 'finalizing' && (
				<Card className="p-5 sm:p-6">
					<div className="flex items-center gap-4">
						<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-tertiary/30 bg-tertiary/10">
							<Loader2 size={18} className="animate-spin text-tertiary" />
						</div>
						<div>
							<p className="text-[13px] font-semibold text-primary">Finalising share…</p>
							<p className="mt-0.5 text-[11px] text-secondary">Verifying upload integrity and activating your link</p>
						</div>
					</div>
				</Card>
			)}

			{phase === 'ready' && (
				<Card accent className="animate-in fade-in slide-in-from-bottom-3 duration-400">
					<div className="p-5 sm:p-7">
						<div className="mb-5">
							<CardHeader
								eyebrow="Active"
								title="Share link ready"
								description="Your files are encrypted and live. Share the link below — only recipients with this link can access the files."
								action={
									<button type="button" onClick={handleReset} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-quaternary bg-quaternary/30 px-3 py-1.5 text-[11px] font-medium text-primary transition-colors hover:bg-quaternary/60">
										<RotateCcw size={11} strokeWidth={2} />
										New share
									</button>
								}
							/>
						</div>

						<div className="mt-2 flex items-center gap-2 rounded-xl border border-tertiary/30 bg-tertiary/6 p-1 pl-4">
							<p className="min-w-0 flex-1 truncate font-mono text-[11px] text-primary">{shareUrl}</p>
							<div className="flex shrink-0 items-center gap-1">
								<button type="button" onClick={handleCopyLink} className="flex h-8 items-center gap-1.5 rounded-lg bg-tertiary px-3 text-[11px] font-semibold text-background transition-all hover:bg-tertiary/90 active:scale-[0.97]">
									{copied ? <CheckCircle2 size={12} /> : <Copy size={12} />}
									{copied ? 'Copied!' : 'Copy'}
								</button>
								<a href={shareUrl} target="_blank" rel="noopener noreferrer" className="flex h-8 w-8 items-center justify-center rounded-lg border border-quaternary bg-quaternary/30 text-secondary transition-colors hover:bg-quaternary/60 hover:text-primary">
									<ExternalLink size={12} />
								</a>
							</div>
						</div>

						<div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
							<MetaTile label="Files" value={`${files.length} file${files.length === 1 ? '' : 's'}`} sub={formatBytes(totalBytes)} />
							<MetaTile label="Encrypted size" value={formatBytes(encryptedSummary.objectSize)} sub={`${encryptedSummary.partCount} part${encryptedSummary.partCount === 1 ? '' : 's'}`} />
							<MetaTile label="Uses" value={usesSummary} />
						</div>

						<div className="mt-4 flex items-center gap-2 rounded-xl border border-tertiary/20 bg-tertiary/6 px-4 py-3">
							<ShieldCheck size={15} className="shrink-0 text-tertiary" strokeWidth={1.75} />
							<p className="text-[12px] leading-relaxed text-secondary">
								Encrypted with <span className="font-semibold text-primary">XChaCha20-Poly1305</span> · Key lives only in this browser tab · Server never sees plaintext
							</p>
						</div>
					</div>
				</Card>
			)}

			{phase === 'error' && (
				<div className="pt-1">
					<button
						type="button"
						onClick={() => {
							resetToIdle();
						}}
						className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-red-500/20 px-6 font-semibold text-red-400 transition-all hover:bg-red-500/30 active:scale-[0.98]">
						<RotateCcw className="size-4" />
						Retry
					</button>
				</div>
			)}
		</div>
	);
}

function MetaTile({ label, value, sub }) {
	return (
		<div className="rounded-lg border border-quaternary/60 bg-quaternary/15 px-3.5 py-2.5 transition-colors hover:bg-quaternary/25">
			<p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-secondary/70">{label}</p>
			<p className="mt-1 truncate text-[13px] font-semibold text-primary">{value}</p>
			{sub && <p className="mt-0.5 truncate text-[11px] text-secondary">{sub}</p>}
		</div>
	);
}
