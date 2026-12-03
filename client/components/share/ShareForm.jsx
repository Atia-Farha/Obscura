'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { AlertTriangle, Check, CheckCircle2, Clock, CloudUpload, Copy, Crown, Download, ExternalLink, Hash, Infinity as InfinityIcon, KeyRound, Loader2, Lock, RotateCcw, ShieldCheck, Share2, Sparkles, X, Zap } from 'lucide-react';
import FileDropzone from './FileDropzone';
import { useEncryptShare } from './useEncryptShare';
import { Card, CardHeader } from '../ui/Card';
import ConfirmDialog from '../ui/ConfirmDialog';
import { labelClass, fieldClass } from '../../lib/fieldClasses';
import { formatBytes, formatDuration } from '../../lib/format';
import { formatErrorMessage } from '../../lib/formatError';
import { createCheckoutSession } from '../../lib/subscriptions';
import { useTier } from '../../lib/useTier';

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

	const { tier, isPro, maxShareSize: MAX_TOTAL_BYTES, maxExpiryHours } = useTier();
	const MAX_DURATION_MIN = maxExpiryHours * 60;

	const [phase, setPhase] = useState('idle');
	const [progress, setProgress] = useState({ bytesProcessed: 0, totalBytes: 0 });
	const [uploadProgress, setUploadProgress] = useState({ uploadedParts: 0, totalParts: 0 });
	const [encryptedSummary, setEncryptedSummary] = useState({ objectSize: 0 });
	const [shareUrl, setShareUrl] = useState('');
	const [copied, setCopied] = useState(false);
	const [downloaded, setDownloaded] = useState(false);
	const [shared, setShared] = useState(false);
	const [showResetConfirm, setShowResetConfirm] = useState(false);
	const securedRef = useRef(false);

	const DEFAULT_FORM_VALUES = {
		useMode: 'unlimited',
		uses: 1,
		hours: 0,
		minutes: 10,
	};

	const { register, control, getValues, setValue, reset, handleSubmit, formState } = useForm({
		defaultValues: { ...DEFAULT_FORM_VALUES },
		mode: 'onChange',
	});

	const { errors } = formState;

	const useMode = useWatch({ control, name: 'useMode' });
	const hoursVal = useWatch({ control, name: 'hours' });
	const minutesVal = useWatch({ control, name: 'minutes' });
	const usesVal = useWatch({ control, name: 'uses' });

	const totalBytes = useMemo(() => files.reduce((sum, f) => sum + (f.size || 0), 0), [files]);
	const overLimit = totalBytes > MAX_TOTAL_BYTES;
	const totalMinutes = Number(hoursVal) * 60 + Number(minutesVal);
	const durationIsZero = totalMinutes === 0;
	const durationOverMax = totalMinutes > MAX_DURATION_MIN;
	const durationValid = totalMinutes > 0 && totalMinutes <= MAX_DURATION_MIN;
	const usesValid = useMode !== 'limited' || (Number.isFinite(Number(usesVal)) && Number(usesVal) >= 1);
	const canSubmit = files.length > 0 && !overLimit && durationValid && usesValid && Object.keys(errors).length === 0 && phase === 'idle';

	const progressPercent = progress.totalBytes > 0 ? Math.min(100, Math.round((progress.bytesProcessed / progress.totalBytes) * 100)) : 0;

	const handleStatus = useCallback(({ phase: nextPhase, ...rest }) => {
		switch (nextPhase) {
			case 'progress': {
				if (typeof rest.uploadedParts === 'number') {
					setUploadProgress({ uploadedParts: rest.uploadedParts, totalParts: rest.totalParts });
				} else if (typeof rest.bytesProcessed === 'number') {
					setProgress({ bytesProcessed: rest.bytesProcessed, totalBytes: rest.totalBytes });
				}
				break;
			}
			case 'encrypting': {
				setProgress({ bytesProcessed: 0, totalBytes: rest.totalBytes ?? 0 });
				setPhase('encrypting');
				break;
			}
			case 'ready':
				setShareUrl(rest.shareUrl);
				setEncryptedSummary({ objectSize: rest.objectSize });
				setPhase('ready');
				toast.success('Share link created.');
				break;
			case 'error':
				toast.error(formatErrorMessage(rest, 'Failed to create share link.'));
				setPhase('error');
				break;
			case 'aborted':
				toast.info('Upload cancelled.');
				break;
			default:
				setPhase(nextPhase);
		}
	}, []);

	const { encryptShare, abortShare, cleanup } = useEncryptShare({
		getValues,
		useMode,
		files,
		maxShareSize: MAX_TOTAL_BYTES,
		onStatus: handleStatus,
	});

	useEffect(() => {
		return () => {
			cleanup();
		};
	}, [cleanup]);

	const clampDuration = (fieldName) => {
		const currentHours = Number(getValues('hours')) || 0;
		const currentMinutes = Number(getValues('minutes')) || 0;
		const totalMin = currentHours * 60 + currentMinutes;

		if (currentHours > maxExpiryHours) {
			setValue('hours', maxExpiryHours, { shouldValidate: true, shouldDirty: true });
			setValue('minutes', 0, { shouldValidate: true, shouldDirty: true });
		} else if (totalMin > MAX_DURATION_MIN) {
			if (fieldName === 'hours') {
				setValue('minutes', 0, { shouldValidate: true, shouldDirty: true });
			} else {
				const allowedMin = MAX_DURATION_MIN - currentHours * 60;
				setValue('minutes', Math.max(0, allowedMin), { shouldValidate: true, shouldDirty: true });
			}
		}
	};

	const handleHoursChange = (e) => {
		const raw = e.target.value;
		if (raw === '') {
			setValue('hours', '', { shouldValidate: true, shouldDirty: true });
			return;
		}
		const num = Number(raw);
		if (!Number.isFinite(num) || num < 0) {
			setValue('hours', 0, { shouldValidate: true, shouldDirty: true });
			return;
		}
		setValue('hours', num, { shouldValidate: true, shouldDirty: true });
		clampDuration('hours');
	};

	const handleMinutesChange = (e) => {
		const raw = e.target.value;
		if (raw === '') {
			setValue('minutes', '', { shouldValidate: true, shouldDirty: true });
			return;
		}
		const num = Number(raw);
		if (!Number.isFinite(num) || num < 0) {
			setValue('minutes', 0, { shouldValidate: true, shouldDirty: true });
			return;
		}
		if (num > 59) {
			setValue('minutes', 59, { shouldValidate: true, shouldDirty: true });
			return;
		}
		setValue('minutes', num, { shouldValidate: true, shouldDirty: true });
		clampDuration('minutes');
	};

	const handleHoursBlur = (e) => {
		const num = Number(e.target.value);
		if (num > maxExpiryHours) {
			setValue('hours', maxExpiryHours, { shouldValidate: true, shouldDirty: true });
			setValue('minutes', 0, { shouldValidate: true, shouldDirty: true });
			toast.error(`Maximum expiry is ${formatDuration(maxExpiryHours, 0)} on your ${tier} plan.`);
		}
	};

	const handleMinutesBlur = (e) => {
		const num = Number(e.target.value);
		const currentHours = Number(getValues('hours')) || 0;
		const totalMin = currentHours * 60 + num;
		if (totalMin > MAX_DURATION_MIN) {
			const allowedMin = MAX_DURATION_MIN - currentHours * 60;
			setValue('minutes', Math.max(0, allowedMin), { shouldValidate: true, shouldDirty: true });
			toast.error(`Maximum expiry is ${formatDuration(maxExpiryHours, 0)} on your ${tier} plan.`);
		}
	};

	useEffect(() => {
		if (phase !== 'ready') return undefined;

		const handleBeforeUnload = (event) => {
			if (securedRef.current) return;
			event.preventDefault();
			event.returnValue = '';
			return '';
		};

		window.addEventListener('beforeunload', handleBeforeUnload);
		return () => window.removeEventListener('beforeunload', handleBeforeUnload);
	}, [phase]);

	const resetToIdle = () => {
		cleanup();
		setEncryptedSummary({ objectSize: 0 });
		setShareUrl('');
		setCopied(false);
		setDownloaded(false);
		setShared(false);
		securedRef.current = false;
		setPhase('idle');
		setProgress({ bytesProcessed: 0, totalBytes: 0 });
		setUploadProgress({ uploadedParts: 0, totalParts: 0 });
	};

	const resetFormToDefaults = () => {
		reset(DEFAULT_FORM_VALUES, { keepDefaultValues: true });
	};

	const clearAllFiles = () => {
		setFiles([]);
		resetToIdle();
	};

	const handleAddFiles = (newFiles) => {
		if (phase !== 'idle') {
			toast.error('Files can’t be changed while a share is in progress.');
			return;
		}
		setFiles((prev) => [...prev, ...newFiles]);
	};

	const handleRemoveFile = (id) => {
		if (phase !== 'idle') {
			toast.error('Files can’t be changed while a share is in progress.');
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
			toast.error(`Files exceed the ${tier} plan limit of ${formatBytes(MAX_TOTAL_BYTES)} (currently ${formatBytes(totalBytes)}).`);
			return;
		}

		await encryptShare({ totalBytes });
	};

	const handleAbort = async () => {
		await abortShare();
		resetToIdle();
	};

	const handleReset = () => {
		if (!securedRef.current) {
			setShowResetConfirm(true);
			return;
		}
		resetToIdle();
		setFiles([]);
		resetFormToDefaults();
	};

	const confirmReset = () => {
		setShowResetConfirm(false);
		resetToIdle();
		setFiles([]);
		resetFormToDefaults();
	};

	const usesSummary = useMode === 'unlimited' ? 'Unlimited' : `${usesVal} use${Number(usesVal) === 1 ? '' : 's'}`;
	const isBusy = phase === 'preparing' || phase === 'encrypting' || phase === 'uploading' || phase === 'finalizing';

	const handleCopyLink = async () => {
		try {
			await navigator.clipboard.writeText(shareUrl);
			setCopied(true);
			securedRef.current = true;
			toast.success('Link copied to clipboard.');
			setTimeout(() => setCopied(false), 2500);
		} catch {
			toast.error('Could not copy. Please copy the link manually.');
		}
	};

	const handleSelectAll = (event) => {
		const range = document.createRange();
		range.selectNodeContents(event.currentTarget);
		const selection = window.getSelection();
		selection.removeAllRanges();
		selection.addRange(range);
	};

	const handleDownload = () => {
		const stamp = new Date().toISOString().replace(/[:.]/g, '-');
		const body = [`Obscura share link`, `Generated: ${new Date().toLocaleString()}`, `Uses: ${usesSummary}`, `Expires in: ${formatDuration(Number(hoursVal), Number(minutesVal))}`, ``, shareUrl, ``, `Keep this file private. Anyone with the link can download the files.`].join('\n');

		const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `obscura-share-${stamp}.txt`;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		URL.revokeObjectURL(url);

		setDownloaded(true);
		securedRef.current = true;
		toast.success('Saved to your downloads folder.');
	};

	const handleNativeShare = async () => {
		if (typeof navigator === 'undefined' || !navigator.share) {
			toast.error('Native sharing is not supported in this browser. Use Copy or Download instead.');
			return;
		}

		try {
			await navigator.share({
				title: 'Obscura share link',
				text: shareUrl,
			});
			setShared(true);
			securedRef.current = true;
		} catch (err) {
			if (err?.name !== 'AbortError') {
				toast.error('Could not open the share sheet.');
			}
		}
	};

	const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
	const isSecured = copied || downloaded || shared;

	return (
		<div className="space-y-6">
			<Card className="p-5 sm:p-7">
				<div className="mb-6">
					<CardHeader
						eyebrow="Step 1"
						title="Select files"
						description={`Drop one or more files. Encrypted before upload, max ${formatBytes(MAX_TOTAL_BYTES)} total on your ${tier} plan.`}
						action={
							files.length > 0 &&
							!isBusy && (
								<button type="button" onClick={clearAllFiles} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-quaternary/80 bg-quaternary/20 px-2.5 py-1.5 text-[11px] font-semibold text-primary transition-colors duration-500 hover:border-tertiary/40 hover:bg-quaternary/40 hover:text-tertiary">
									<X size={11} strokeWidth={2.25} />
									Clear all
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
								<button key={mode.id} type="button" onClick={() => setValue('useMode', mode.id)} disabled={isBusy} aria-pressed={isActive} className={`group relative flex flex-col items-start gap-1.5 overflow-hidden rounded-xl border px-4 py-3.5 text-left transition-all duration-500 disabled:cursor-not-allowed disabled:opacity-50 ${isActive ? 'border-tertiary/60 bg-tertiary/8 shadow-[0_0_0_1px_rgba(242,174,112,0.15),0_0_24px_rgba(242,174,112,0.08)]' : 'border-quaternary/70 bg-quaternary/15 hover:border-quaternary hover:bg-quaternary/25'}`}>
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
						<div className="mt-2 w-full animate-in fade-in slide-in-from-top-1 duration-500">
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
						<span className="text-[10.5px] uppercase tracking-[0.14em] text-secondary/70">max {formatDuration(maxExpiryHours, 0)}</span>
					</div>

					<div className="grid grid-cols-2 gap-3">
						<div>
							<div className="relative">
								<input id="hours-input" type="number" min={0} max={maxExpiryHours} disabled={isBusy} aria-invalid={durationIsZero || durationOverMax || !!errors.hours} className={`${fieldClass(durationIsZero || durationOverMax || errors.hours)} pr-9`} {...register('hours', { required: 'Required.', min: { value: 0, message: 'Minimum 0.' }, max: { value: maxExpiryHours, message: `Maximum ${maxExpiryHours} hours on your ${tier} plan.` }, valueAsNumber: true })} onChange={handleHoursChange} onBlur={handleHoursBlur} />
								<span className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-medium ${durationIsZero || durationOverMax ? 'text-red-400' : 'text-secondary'}`}>h</span>
							</div>
							{errors.hours && <p className="mt-1.5 text-[11px] text-red-400">{errors.hours.message}</p>}
						</div>

						<div>
							<div className="relative">
								<input id="minutes-input" type="number" min={0} max={59} disabled={isBusy} aria-invalid={durationIsZero || durationOverMax || !!errors.minutes} className={`${fieldClass(durationIsZero || durationOverMax || errors.minutes)} pr-9`} {...register('minutes', { required: 'Required.', min: { value: 0, message: 'Minimum 0.' }, max: { value: 59, message: 'Maximum 59.' }, valueAsNumber: true })} onChange={handleMinutesChange} onBlur={handleMinutesBlur} />
								<span className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-medium ${durationIsZero || durationOverMax ? 'text-red-400' : 'text-secondary'}`}>m</span>
							</div>
							{errors.minutes && <p className="mt-1.5 text-[11px] text-red-400">{errors.minutes.message}</p>}
						</div>
					</div>

					{durationIsZero ? (
						<p role="alert" className="mt-1 flex items-center gap-2 text-[12px] text-red-400">
							<AlertTriangle size={12} className="shrink-0" strokeWidth={2} />
							<span>Set an expiration time greater than 0.</span>
						</p>
					) : (
						<div className="mt-1 flex items-center gap-2 text-[12px] text-secondary">
							<Clock size={12} className="text-tertiary" strokeWidth={2} />
							<span>
								Link expires in <span className="font-semibold text-primary">{formatDuration(Number(hoursVal), Number(minutesVal))}</span>
							</span>
						</div>
					)}
				</div>
			</Card>

			{phase === 'idle' && !isPro && totalBytes > 0 && <UpgradeBanner variant={overLimit ? 'hard' : totalBytes / MAX_TOTAL_BYTES > 0.8 ? 'soft' : null} overLimit={overLimit} currentBytes={totalBytes} maxBytes={MAX_TOTAL_BYTES} />}

			{phase === 'idle' && (
				<div className="pt-1">
					<button type="button" onClick={() => handleSubmit(handleGenerate)()} disabled={!canSubmit} className={`group flex h-11 w-full items-center justify-center gap-2 rounded-lg px-6 font-semibold transition-all duration-500 ${canSubmit ? 'bg-tertiary text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98]' : 'bg-tertiary/40 text-background/80 disabled:cursor-not-allowed'}`}>
						<Lock className="size-4 transition-transform duration-500 group-hover:scale-110" />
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
							<p className="text-[13px] font-semibold text-primary">Initializing encryption…</p>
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
						<button type="button" onClick={handleAbort} className="shrink-0 rounded-lg border border-quaternary bg-quaternary/30 px-3 py-1.5 text-[11px] font-medium text-secondary transition-colors duration-500 hover:bg-quaternary/60 hover:text-tertiary">
							Cancel
						</button>
					</div>

					<div className="space-y-1.5">
						<div className="flex items-center justify-between text-[11px]">
							<span className="text-secondary">ZIP → Encrypt → Buffer</span>
							<span className="font-semibold text-primary">{progressPercent}%</span>
						</div>
						<div className="h-1.5 w-full overflow-hidden rounded-full bg-quaternary/60">
							<div className="h-full rounded-full bg-gradient-to-r from-tertiary to-tertiary/70 transition-all duration-500" style={{ width: progress.totalBytes > 0 ? `${Math.max(2, progressPercent)}%` : '0%' }} />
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
							</div>
						</div>
						<button type="button" onClick={handleAbort} className="shrink-0 rounded-lg border border-quaternary bg-quaternary/30 px-3 py-1.5 text-[11px] font-medium text-secondary transition-colors duration-500 hover:bg-quaternary/60 hover:text-tertiary">
							Cancel
						</button>
					</div>

					<div className="space-y-1.5">
						<div className="flex items-center justify-between text-[11px]">
							<span className="text-secondary">Uploading</span>
							<span className="font-semibold text-primary">{uploadProgress.totalParts > 0 ? Math.round((uploadProgress.uploadedParts / uploadProgress.totalParts) * 100) : 0}%</span>
						</div>
						<div className="h-1.5 w-full overflow-hidden rounded-full bg-quaternary/60">
							<div className="h-full rounded-full bg-gradient-to-r from-tertiary to-tertiary/70 transition-all duration-500" style={{ width: uploadProgress.totalParts > 0 ? `${Math.max(2, Math.round((uploadProgress.uploadedParts / uploadProgress.totalParts) * 100))}%` : '2%' }} />
						</div>
					</div>
				</Card>
			)}

			{phase === 'finalizing' && (
				<Card className="p-5 sm:p-6">
					<div className="flex items-center gap-4">
						<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-tertiary/30 bg-tertiary/10">
							<Loader2 size={18} className="animate-spin text-tertiary" />
						</div>
						<div>
							<p className="text-[13px] font-semibold text-primary">Finalizing share…</p>
							<p className="mt-0.5 text-[11px] text-secondary">Verifying upload integrity and activating your link</p>
						</div>
					</div>
				</Card>
			)}

			{phase === 'ready' && (
				<Card accent className="animate-in fade-in slide-in-from-bottom-3 duration-500">
					<div className="p-5 sm:p-7">
						<div className="mb-5">
							<CardHeader
								eyebrow="Active"
								title="Share link ready"
								description="Your files are encrypted and live. Share the link below. only recipients with this link can access the files."
								action={
									<button type="button" onClick={handleReset} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-quaternary bg-quaternary/30 px-3 py-1.5 text-[11px] font-medium text-primary transition-colors duration-500 hover:bg-quaternary/60 hover:text-tertiary">
										<RotateCcw size={11} strokeWidth={2} />
										New share
									</button>
								}
							/>
						</div>

						<div className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${isSecured ? 'border-emerald-500/25 bg-emerald-500/5' : 'border-red-500/30 bg-red-500/5'}`} role="status">
							{isSecured ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-400" strokeWidth={2} /> : <AlertTriangle size={16} className="mt-0.5 shrink-0 text-red-400" strokeWidth={2} />}
							<div className="min-w-0 flex-1">
								<p className={`text-[12.5px] font-semibold ${isSecured ? 'text-emerald-300' : 'text-red-300'}`}>{isSecured ? 'Link saved. You can safely leave this page.' : 'Save this link now. You will not see it again.'}</p>
								<p className="mt-1 text-[11.5px] leading-relaxed text-secondary">{isSecured ? 'The decryption key lives in the link. Anyone who has it can open the share.' : 'The decryption key is baked into this link. Once you leave, it is unrecoverable.'}</p>
							</div>
						</div>

						<button type="button" onClick={handleCopyLink} className={`mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg text-[13px] font-semibold transition-all duration-500 active:scale-[0.98] ${copied ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30' : 'bg-tertiary text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)]'}`}>
							{copied ? <CheckCircle2 size={15} strokeWidth={2.25} /> : <Copy size={15} strokeWidth={2.25} />}
							{copied ? 'Link copied to clipboard' : 'Copy link to clipboard'}
						</button>

						<div className="mt-2 flex flex-col gap-2">
							{canNativeShare && (
								<button type="button" onClick={handleNativeShare} className={`flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border text-[11.5px] font-semibold transition-all duration-500 active:scale-[0.98] ${shared ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-quaternary/80 bg-quaternary/20 text-primary hover:border-tertiary/40 hover:bg-quaternary/40 hover:text-tertiary'}`}>
									{shared ? <CheckCircle2 size={12} strokeWidth={2.25} /> : <Share2 size={12} strokeWidth={2.25} />}
									{shared ? 'Shared' : 'Share via…'}
								</button>
							)}

							<div className="flex flex-col gap-2 sm:flex-row">
								<button type="button" onClick={handleDownload} className={`flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border text-[11.5px] font-semibold transition-all duration-500 active:scale-[0.98] ${downloaded ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-quaternary/80 bg-quaternary/20 text-primary hover:border-tertiary/40 hover:bg-quaternary/40 hover:text-tertiary'}`}>
									{downloaded ? <CheckCircle2 size={12} strokeWidth={2.25} /> : <Download size={12} strokeWidth={2.25} />}
									{downloaded ? 'Downloaded' : 'Download link info'}
								</button>

								<a href={shareUrl} target="_blank" rel="noopener noreferrer" className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-quaternary/80 bg-quaternary/20 text-[11.5px] font-semibold text-primary transition-all duration-500 hover:border-tertiary/40 hover:bg-quaternary/40 hover:text-tertiary">
									<ExternalLink size={12} strokeWidth={2.25} />
									Open preview
								</a>
							</div>
						</div>

						<details className="group mt-3 overflow-hidden rounded-xl border border-quaternary/60 bg-quaternary/10 [&_summary::-webkit-details-marker]:hidden">
							<summary onClick={(e) => e.preventDefault()} className="flex cursor-default list-none items-center justify-between gap-3 px-4 py-3 text-[12px] font-medium text-secondary">
								<span className="flex items-center gap-2">
									<Hash size={12} strokeWidth={2.25} className="text-tertiary/80" />
									Show full link
								</span>
								<button
									type="button"
									onClick={(e) => {
										e.preventDefault();
										const details = e.currentTarget.closest('details');
										if (details) details.open = !details.open;
									}}
									className="rounded-md border border-quaternary/80 bg-quaternary/30 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-secondary transition-colors duration-500 hover:border-tertiary/40 hover:bg-quaternary/60 hover:text-tertiary">
									<span className="group-open:hidden">Reveal</span>
									<span className="hidden group-open:inline">Hide</span>
								</button>
							</summary>

							<div className="border-t border-quaternary/60 px-4 py-3">
								<div className="flex items-stretch gap-2 rounded-lg border border-quaternary/80 bg-input-bg p-2">
									<p onClick={handleSelectAll} className="flex min-w-0 flex-1 select-all items-center break-all font-mono text-[11.5px] leading-relaxed text-primary">
										{shareUrl}
									</p>
									<button type="button" onClick={handleCopyLink} className="flex h-auto shrink-0 items-center gap-1 self-center rounded-md border border-quaternary bg-quaternary/30 px-2 py-1 text-[10.5px] font-semibold text-primary transition-colors duration-500 hover:border-tertiary/40 hover:bg-quaternary/60 hover:text-tertiary" title="Copy full link">
										<Copy size={11} strokeWidth={2.25} />
										Copy
									</button>
								</div>

								<p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-secondary">
									<KeyRound size={11} className="mt-0.5 shrink-0 text-tertiary/80" strokeWidth={2.25} />
									<span>
										The highlighted part after the <span className="font-mono text-tertiary/90">#</span> is the decryption key. It only lives in the link itself. Never share the key without the URL, or the URL without the key.
									</span>
								</p>
							</div>
						</details>

						<div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
							<MetaTile label="Files" value={`${files.length} file${files.length === 1 ? '' : 's'}`} sub={formatBytes(totalBytes)} />
							<MetaTile label="Encrypted size" value={formatBytes(encryptedSummary.objectSize)} />
							<MetaTile label="Uses" value={usesSummary} />
						</div>

						<div className="mt-4 flex items-center gap-2 rounded-xl border border-tertiary/20 bg-tertiary/6 px-4 py-3">
							<ShieldCheck size={15} className="shrink-0 text-tertiary" strokeWidth={1.75} />
							<p className="text-[12px] leading-relaxed text-secondary">
								Encrypted with <span className="font-semibold text-primary">XChaCha20-Poly1305</span>. Key lives only in the file sharing link. Server never sees plaintext.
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
						className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-red-500/20 px-6 font-semibold text-red-400 transition-all duration-500 hover:bg-red-500/30 hover:text-red-300 active:scale-[0.98]">
						<RotateCcw className="size-4" />
						Retry
					</button>
				</div>
			)}

			<ConfirmDialog open={showResetConfirm} title="Start a new share?" description="You haven't saved this link yet. Once you start a new share, this link will be gone forever and the files will be unrecoverable." confirmLabel="Continue anyway" cancelLabel="Keep link" destructive onConfirm={confirmReset} onCancel={() => setShowResetConfirm(false)} />
		</div>
	);
}

function MetaTile({ label, value, sub }) {
	return (
		<div className="rounded-lg border border-quaternary/60 bg-quaternary/15 px-3.5 py-2.5 transition-colors duration-500 hover:bg-quaternary/25">
			<p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-secondary/70">{label}</p>
			<p className="mt-1 truncate text-[13px] font-semibold text-primary">{value}</p>
			{sub && <p className="mt-0.5 truncate text-[11px] text-secondary">{sub}</p>}
		</div>
	);
}

function UpgradeBanner({ variant, currentBytes, maxBytes }) {
	const [loading, setLoading] = useState(false);

	if (!variant) return null;

	const isHard = variant === 'hard';

	const handleUpgrade = async () => {
		setLoading(true);
		try {
			const result = await createCheckoutSession();
			if (result?.url) window.open(result.url, '_blank', 'noopener,noreferrer');
			else toast.error('Could not start checkout. Please try again.');
		} catch (err) {
			toast.error(formatErrorMessage(err, 'Could not start checkout.'));
		} finally {
			setLoading(false);
		}
	};

	return (
		<div role="status" className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${isHard ? 'border-red-500/30 bg-red-500/8' : 'border-tertiary/30 bg-tertiary/8'}`}>
			<div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isHard ? 'bg-red-500/15 text-red-400' : 'bg-tertiary/15 text-tertiary'}`}>{isHard ? <Sparkles size={15} strokeWidth={1.75} /> : <Crown size={15} strokeWidth={1.75} />}</div>

			<div className="min-w-0 flex-1">
				<p className={`text-[12.5px] font-semibold ${isHard ? 'text-red-300' : 'text-primary'}`}>{isHard ? `Files exceed the FREE plan (${formatBytes(maxBytes)} max)` : `You're approaching the FREE plan limit`}</p>

				<p className="mt-0.5 text-[11.5px] leading-relaxed text-secondary">{isHard ? `Currently ${formatBytes(currentBytes)} selected. PRO unlocks 2 GB per share, 7-day links, and 25 active shares.` : `Currently ${formatBytes(currentBytes)} of ${formatBytes(maxBytes)} used. PRO raises the cap to 2 GB.`}</p>
			</div>

			<button type="button" onClick={handleUpgrade} disabled={loading} className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-tertiary px-3 text-[11px] font-semibold text-background shadow-[0_0_14px_rgba(242,174,112,0.25)] transition-all duration-300 hover:bg-tertiary/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60">
				{loading ? <Loader2 size={11} className="animate-spin" /> : <Crown size={11} strokeWidth={2} />}
				{loading ? 'Redirecting…' : 'Upgrade'}
			</button>
		</div>
	);
}
