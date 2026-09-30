// Share form component
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Check, Clock, Hash, Infinity as InfinityIcon, Loader2, Lock, RotateCcw, ShieldCheck, Zap } from 'lucide-react';
import FileDropzone from './FileDropzone';
import { formatBytes, formatDuration } from '../../lib/format';
import { generateCEK, encodeCEK } from '../../lib/crypto/keys.js';
import { createPipeline } from '../../lib/pipeline/client.js';

const MAX_TOTAL_BYTES = 250 * 1024 * 1024;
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

function clampInt(value, min, max) {
	const num = Number.parseInt(value, 10);
	if (!Number.isFinite(num)) return min;
	return Math.max(min, Math.min(max, num));
}

function Card({ children, accent = false, className = '' }) {
	return (
		<section className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br from-quaternary/30 via-quaternary/15 to-quaternary/20 backdrop-blur-sm transition-all duration-200 ${accent ? 'border-tertiary/40 shadow-[0_0_0_1px_rgba(242,174,112,0.08)]' : 'border-quaternary/70'} ${className}`}>
			{accent && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-tertiary/60 to-transparent" />}
			{children}
		</section>
	);
}

function CardHeader({ eyebrow, title, description, action }) {
	return (
		<div className="flex items-start justify-between gap-4">
			<div className="space-y-1.5">
				{eyebrow && <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-tertiary/80">{eyebrow}</span>}
				<h2 className="font-bricolage text-[17px] font-semibold tracking-tight text-primary sm:text-[19px]">{title}</h2>
				{description && <p className="max-w-md text-[12.5px] leading-relaxed text-secondary">{description}</p>}
			</div>
			{action}
		</div>
	);
}

export default function ShareForm() {
	const [files, setFiles] = useState([]);
	const [useMode, setUseMode] = useState('unlimited');
	const [uses, setUses] = useState(1);
	const [hours, setHours] = useState(0);
	const [minutes, setMinutes] = useState(10);

	const [phase, setPhase] = useState('idle');
	const [progress, setProgress] = useState({ bytesProcessed: 0, totalBytes: 0 });
	const [encryptedSummary, setEncryptedSummary] = useState({ objectSize: 0, partCount: 0 });

	const partsRef = useRef([]);
	const objectSizeRef = useRef(0);
	const cekBytesRef = useRef(null);
	const cekBase64urlRef = useRef(null);
	const pipelineRef = useRef(null);

	const totalBytes = useMemo(() => files.reduce((sum, f) => sum + (f.size || 0), 0), [files]);
	const overLimit = totalBytes > MAX_TOTAL_BYTES;
	const totalMinutes = hours * 60 + minutes;
	const durationValid = totalMinutes > 0 && totalMinutes <= MAX_DURATION_MIN;
	const usesValid = useMode !== 'limited' || (Number.isFinite(uses) && uses >= 1);
	const canSubmit = files.length > 0 && !overLimit && durationValid && usesValid && phase === 'idle';

	const progressPercent = progress.totalBytes > 0 ? Math.min(100, Math.round((progress.bytesProcessed / progress.totalBytes) * 100)) : 0;

	useEffect(() => {
		return () => {
			pipelineRef.current?.destroy();
		};
	}, []);

	const resetToIdle = () => {
		pipelineRef.current?.destroy();
		pipelineRef.current = null;
		partsRef.current = [];
		objectSizeRef.current = 0;
		cekBytesRef.current = null;
		cekBase64urlRef.current = null;
		setEncryptedSummary({ objectSize: 0, partCount: 0 });
		setPhase('idle');
		setProgress({ bytesProcessed: 0, totalBytes: 0 });
	};

	const handleAddFiles = (newFiles) => {
		setFiles((prev) => [...prev, ...newFiles]);
		if (phase !== 'idle') resetToIdle();
	};

	const handleRemoveFile = (id) => {
		setFiles((prev) => prev.filter((f) => f.id !== id));
		if (phase !== 'idle') resetToIdle();
	};

	const handleHoursChange = (event) => {
		setHours(clampInt(event.target.value, 0, 12));
	};

	const handleMinutesChange = (event) => {
		setMinutes(clampInt(event.target.value, 0, 59));
	};

	const handleUsesChange = (event) => {
		setUses(clampInt(event.target.value, 1, 9999));
	};

	const handleGenerate = async () => {
		if (files.length === 0) {
			toast.error('Add at least one file before generating a link.');
			return;
		}
		if (overLimit) {
			toast.error(`Files exceed 250 MB limit (currently ${formatBytes(totalBytes)}).`);
			return;
		}
		if (!durationValid) {
			toast.error('Set an expiration between 1 minute and 12 hours.');
			return;
		}
		if (!usesValid) {
			toast.error('Max opens must be at least 1.');
			return;
		}

		setPhase('preparing');
		partsRef.current = [];
		objectSizeRef.current = 0;
		setEncryptedSummary({ objectSize: 0, partCount: 0 });

		let cekBytes;
		try {
			cekBytes = await generateCEK();
		} catch (err) {
			toast.error('Failed to initialise encryption. Please reload and try again.');
			setPhase('error');
			return;
		}

		cekBytesRef.current = cekBytes;
		cekBase64urlRef.current = encodeCEK(cekBytes);

		setPhase('encrypting');
		setProgress({ bytesProcessed: 0, totalBytes });

		const pipeline = createPipeline({
			onProgress(bytesProcessed, total) {
				setProgress({ bytesProcessed, totalBytes: total });
			},

			onPart(partNumber, blob, isFinal) {
				partsRef.current.push({ partNumber, blob, isFinal });
			},

			onDone({ partCount, objectSize }) {
				objectSizeRef.current = objectSize;
				setEncryptedSummary({ objectSize, partCount });
				setProgress({ bytesProcessed: objectSize, totalBytes: objectSize });
				setPhase('ready');
				toast.success(`Encrypted ${partCount} part${partCount === 1 ? '' : 's'} (${formatBytes(objectSize)}). Ready to upload.`);
			},

			onError(message) {
				toast.error(`Encryption failed: ${message}`);
				setPhase('error');
				pipelineRef.current = null;
			},
		});

		pipelineRef.current = pipeline;
		const rawFiles = files.map((entry) => entry.file);
		pipeline.start(rawFiles, cekBytes);
	};

	const handleAbort = () => {
		pipelineRef.current?.abort();
		resetToIdle();
		toast.info('Encryption cancelled.');
	};

	const handleReset = () => {
		resetToIdle();
		setFiles([]);
	};

	const inputClass = 'h-10 w-full rounded-lg border border-quaternary bg-[#1d1b2c]/80 px-3.5 text-[13px] text-primary outline-none transition-all placeholder:text-secondary/50 hover:border-quaternary/80 focus:border-tertiary/60 focus:bg-[#1d1b2c] focus:shadow-[0_0_0_3px_rgba(242,174,112,0.15)]';
	const labelClass = 'mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary';

	const usesSummary = useMode === 'unlimited' ? 'Unlimited' : `${uses} use${uses === 1 ? '' : 's'}`;
	const isBusy = phase === 'preparing' || phase === 'encrypting';

	return (
		<div className="space-y-6">
			<Card className="p-5 sm:p-7">
				<div className="mb-6">
					<CardHeader
						eyebrow="Step 1"
						title="Select files"
						description="Drop one or more files. Encrypted before upload, max 250 MB total."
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
								<button
									key={mode.id}
									type="button"
									onClick={() => {
										setUseMode(mode.id);
									}}
									disabled={isBusy}
									aria-pressed={isActive}
									className={`group relative flex flex-col items-start gap-1.5 overflow-hidden rounded-xl border px-4 py-3.5 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${isActive ? 'border-tertiary/60 bg-tertiary/8 shadow-[0_0_0_1px_rgba(242,174,112,0.15),0_0_24px_rgba(242,174,112,0.08)]' : 'border-quaternary/70 bg-quaternary/15 hover:border-quaternary hover:bg-quaternary/25'}`}>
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

							<input id="uses-input" type="number" min={1} max={9999} value={uses} onChange={handleUsesChange} disabled={isBusy} className={inputClass} />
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
								<input id="hours-input" type="number" min={0} max={12} value={hours} onChange={handleHoursChange} disabled={isBusy} className={`${inputClass} pr-9`} />
								<span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-secondary">h</span>
							</div>
						</div>

						<div>
							<div className="relative">
								<input id="minutes-input" type="number" min={0} max={59} value={minutes} onChange={handleMinutesChange} disabled={isBusy} className={`${inputClass} pr-9`} />
								<span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-secondary">m</span>
							</div>
						</div>
					</div>

					<div className="mt-1 flex items-center gap-2 text-[12px] text-secondary">
						<Clock size={12} className="text-tertiary" strokeWidth={2} />
						<span>
							Link expires in <span className="font-semibold text-primary">{formatDuration(hours, minutes)}</span>
						</span>
					</div>
				</div>
			</Card>

			{phase === 'idle' && (
				<div className="pt-1">
					<button
						type="button"
						onClick={handleGenerate}
						disabled={!canSubmit}
						className={`group flex h-11 w-full items-center justify-center gap-2 rounded-lg px-6 font-semibold transition-all duration-200 ${
							canSubmit ? 'bg-tertiary text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98]' : 'bg-tertiary/40 text-background/80 disabled:cursor-not-allowed'
						}`}>
						<Lock className="size-4 transition-transform group-hover:scale-110" />
						Encrypt &amp; Prepare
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

			{phase === 'ready' && (
				<Card accent className="animate-in fade-in slide-in-from-bottom-3 duration-400">
					<div className="p-5 sm:p-7">
						<div className="mb-5">
							<CardHeader
								eyebrow="Encrypted"
								title="Files encrypted and ready"
								description="Your files have been zipped and encrypted locally. The next step will upload the ciphertext to secure storage."
								action={
									<button type="button" onClick={handleReset} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-quaternary bg-quaternary/30 px-3 py-1.5 text-[11px] font-medium text-primary transition-colors hover:bg-quaternary/60">
										<RotateCcw size={11} strokeWidth={2} />
										Start over
									</button>
								}
							/>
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
