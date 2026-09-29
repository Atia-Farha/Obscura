'use client';

import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Check, Clock, Copy, Hash, Infinity as InfinityIcon, Loader2, RotateCcw } from 'lucide-react';
import { Button } from '../ui/button';
import FileDropzone from './FileDropzone';
import { formatBytes, formatDuration, generateToken } from '../../lib/format';

const MAX_TOTAL_BYTES = 250 * 1024 * 1024; // 250 MB
const MAX_DURATION_MIN = 12 * 60; // 12 hours

// Use-mode options shown as radio-style cards.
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

// Reusable card shell.
function Card({ children, accent = false, className = '' }) {
	return (
		<section
			className={`
        relative
        overflow-hidden
        rounded-2xl
        border
        bg-gradient-to-br
        from-quaternary/30
        via-quaternary/15
        to-quaternary/20
        backdrop-blur-sm
        transition-all
        duration-200
        ${accent ? 'border-tertiary/40 shadow-[0_0_0_1px_rgba(242,174,112,0.08)]' : 'border-quaternary/70'}
        ${className}
      `}>
			{accent && (
				<div
					aria-hidden="true"
					className="
            pointer-events-none
            absolute
            inset-x-0
            top-0
            h-px
            bg-gradient-to-r
            from-transparent
            via-tertiary/60
            to-transparent
          "
				/>
			)}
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
	const [useMode, setUseMode] = useState('unlimited'); // 'unlimited' | 'limited'
	const [uses, setUses] = useState(1);
	const [hours, setHours] = useState(0);
	const [minutes, setMinutes] = useState(10);

	const [status, setStatus] = useState('idle');
	const [generatedLink, setGeneratedLink] = useState(null);
	const [expiresAt, setExpiresAt] = useState(null);
	const [copied, setCopied] = useState(false);
	const timeoutRef = useRef(null);

	const totalBytes = useMemo(() => files.reduce((sum, f) => sum + (f.size || 0), 0), [files]);
	const overLimit = totalBytes > MAX_TOTAL_BYTES;
	const totalMinutes = hours * 60 + minutes;
	const durationValid = totalMinutes > 0 && totalMinutes <= MAX_DURATION_MIN;
	const usesValid = useMode !== 'limited' || (Number.isFinite(uses) && uses >= 1);
	const canSubmit = files.length > 0 && !overLimit && durationValid && usesValid && status !== 'generating';

	const resetSuccess = () => {
		setStatus('idle');
		setGeneratedLink(null);
		setExpiresAt(null);
	};

	const handleAddFiles = (newFiles) => {
		setFiles((prev) => [...prev, ...newFiles]);
		resetSuccess();
	};

	const handleRemoveFile = (id) => {
		setFiles((prev) => prev.filter((f) => f.id !== id));
		resetSuccess();
	};

	const handleHoursChange = (event) => {
		setHours(clampInt(event.target.value, 0, 12));
		resetSuccess();
	};

	const handleMinutesChange = (event) => {
		setMinutes(clampInt(event.target.value, 0, 59));
		resetSuccess();
	};

	const handleUsesChange = (event) => {
		setUses(clampInt(event.target.value, 1, 9999));
		resetSuccess();
	};

	const handleGenerate = () => {
		// Surface validation problems as toasts instead of inline banners.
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

		setStatus('generating');
		setGeneratedLink(null);
		setExpiresAt(null);
		setCopied(false);

		timeoutRef.current = setTimeout(() => {
			const token = generateToken(10);
			setGeneratedLink(`https://obscura.app/s/${token}`);
			setExpiresAt(new Date(Date.now() + totalMinutes * 60_000));
			setStatus('success');
			toast.success('Link generated successfully.');
		}, 1200);
	};

	const handleReset = () => {
		if (timeoutRef.current) {
			clearTimeout(timeoutRef.current);
			timeoutRef.current = null;
		}
		resetSuccess();
	};

	const handleCopy = async () => {
		if (!generatedLink) return;
		try {
			await navigator.clipboard.writeText(generatedLink);
			setCopied(true);
			setTimeout(() => setCopied(false), 1800);
			toast.success('Link copied to clipboard.');
		} catch {
			toast.error('Could not copy link to clipboard.');
			setCopied(false);
		}
	};

	const inputClass = `
    h-10
    w-full
    rounded-lg
    border
    border-quaternary
    bg-[#1d1b2c]/80
    px-3.5
    text-[13px]
    text-primary
    outline-none
    transition-all
    placeholder:text-secondary/50
    hover:border-quaternary/80
    focus:border-tertiary/60
    focus:bg-[#1d1b2c]
    focus:shadow-[0_0_0_3px_rgba(242,174,112,0.15)]
  `;

	const labelClass = 'mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary';

	const usesSummary = (() => {
		if (useMode === 'unlimited') return 'Unlimited';
		return `${uses} use${uses === 1 ? '' : 's'}`;
	})();

	return (
		<div className="space-y-6">
			{/* ===== Files card ===== */}
			<Card className="p-5 sm:p-7">
				<div className="mb-6">
					<CardHeader
						eyebrow="Step 1"
						title="Select files"
						description="Drop one or more files. Encrypted before upload, max 250 MB total."
						action={
							files.length > 0 &&
							status !== 'generating' && (
								<button
									type="button"
									onClick={() => {
										setFiles([]);
										resetSuccess();
									}}
									className="
                    shrink-0
                    text-[11px]
                    font-medium
                    text-secondary
                    underline-offset-4
                    transition-colors
                    hover:text-primary
                    hover:underline
                  ">
									Clear
								</button>
							)
						}
					/>
				</div>

				<FileDropzone files={files} onAdd={handleAddFiles} onRemove={handleRemoveFile} maxBytes={MAX_TOTAL_BYTES} />
			</Card>

			{/* ===== Link options card (Uses + Expiration) ===== */}
			<Card className="p-5 sm:p-7">
				<div className="mb-6">
					<CardHeader eyebrow="Step 2" title="Link options" description="Configure how the link behaves once shared." />
				</div>

				{/* Allowed Uses — radio-style cards */}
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
										resetSuccess();
									}}
									aria-pressed={isActive}
									className={`
                    group
                    relative
                    flex
                    flex-col
                    items-start
                    gap-1.5
                    overflow-hidden
                    rounded-xl
                    border
                    px-4
                    py-3.5
                    text-left
                    transition-all
                    duration-200
                    ${isActive ? 'border-tertiary/60 bg-tertiary/8 shadow-[0_0_0_1px_rgba(242,174,112,0.15),0_0_24px_rgba(242,174,112,0.08)]' : 'border-quaternary/70 bg-quaternary/15 hover:border-quaternary hover:bg-quaternary/25'}
                  `}>
									{isActive && (
										<span
											aria-hidden="true"
											className="
                        absolute
                        right-2
                        top-2
                        flex
                        h-4
                        w-4
                        items-center
                        justify-center
                        rounded-full
                        bg-tertiary
                        text-background
                      ">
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

							<input id="uses-input" type="number" min={1} max={9999} value={uses} onChange={handleUsesChange} className={inputClass} />
						</div>
					)}
				</div>

				{/* Divider */}
				<div className="my-7 h-px bg-gradient-to-r from-transparent via-quaternary to-transparent" />

				{/* Expiration */}
				<div className="space-y-3">
					<div className="flex items-center justify-between">
						<label className={labelClass}>Expiration</label>
						<span className="text-[10.5px] uppercase tracking-[0.14em] text-secondary/70">max 12 hours</span>
					</div>

					<div className="grid grid-cols-2 gap-3">
						<div>
							<div className="relative">
								<input id="hours-input" type="number" min={0} max={12} value={hours} onChange={handleHoursChange} className={`${inputClass} pr-9`} />
								<span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-secondary">h</span>
							</div>
						</div>

						<div>
							<div className="relative">
								<input id="minutes-input" type="number" min={0} max={59} value={minutes} onChange={handleMinutesChange} className={`${inputClass} pr-9`} />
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

			{/* ===== Generate / Success ===== */}
			{status !== 'success' && (
				<div className="pt-1">
					<Button
						type="button"
						onClick={handleGenerate}
						disabled={!canSubmit}
						size="lg"
						className={`
              group
              h-11
              w-full
              rounded-lg
              px-6
              font-semibold
              transition-all
              duration-200
              ${canSubmit ? 'bg-tertiary text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)]' : 'bg-tertiary/40 text-background/80'}
            `}>
						{status === 'generating' ? (
							<>
								<Loader2 className="size-4 animate-spin" />
								Generating Link…
							</>
						) : (
							<>
								<Check className="size-4 transition-transform group-hover:scale-110" />
								Generate Link
							</>
						)}
					</Button>
				</div>
			)}

			{status === 'success' && generatedLink && (
				<Card accent className="animate-in fade-in slide-in-from-bottom-3 duration-400">
					<div className="p-5 sm:p-7">
						<div className="mb-5">
							<CardHeader
								eyebrow="Ready"
								title="Your encrypted link is live"
								description="Share it with anyone. It will stop working when the limit is reached or it expires."
								action={
									<button
										type="button"
										onClick={handleReset}
										className="
                      flex
                      shrink-0
                      items-center
                      gap-1.5
                      rounded-lg
                      border
                      border-quaternary
                      bg-quaternary/30
                      px-3
                      py-1.5
                      text-[11px]
                      font-medium
                      text-primary
                      transition-colors
                      hover:bg-quaternary/60
                    ">
										<RotateCcw size={11} strokeWidth={2} />
										New link
									</button>
								}
							/>
						</div>

						{/* Link row */}
						<div
							className="
                flex
                items-stretch
                gap-1.5
                rounded-xl
                border
                border-tertiary/30
                bg-[#1d1b2c]
                p-1.5
                shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]
              ">
							<div className="flex flex-1 items-center truncate px-3 py-1.5 text-[12.5px] font-medium text-primary sm:text-[13px]">{generatedLink}</div>

							<button
								type="button"
								onClick={handleCopy}
								className={`
                  flex
                  shrink-0
                  items-center
                  gap-1.5
                  rounded-lg
                  px-3.5
                  py-1.5
                  text-[12px]
                  font-semibold
                  transition-all
                  duration-200
                  ${copied ? 'bg-quaternary/80 text-primary' : 'bg-tertiary text-background hover:bg-tertiary/90 hover:shadow-[0_0_16px_rgba(242,174,112,0.3)]'}
                `}>
								{copied ? (
									<>
										<Check size={13} strokeWidth={2.5} />
										Copied
									</>
								) : (
									<>
										<Copy size={13} strokeWidth={2} />
										Copy
									</>
								)}
							</button>
						</div>

						{/* Metadata */}
						<div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
							<MetaTile label="Files" value={`${files.length} file${files.length === 1 ? '' : 's'}`} sub={formatBytes(totalBytes)} />
							<MetaTile label="Uses" value={usesSummary} />
							<MetaTile
								label="Expires"
								value={
									expiresAt
										? expiresAt.toLocaleString(undefined, {
												month: 'short',
												day: 'numeric',
												hour: '2-digit',
												minute: '2-digit',
											})
										: '—'
								}
							/>
						</div>
					</div>
				</Card>
			)}
		</div>
	);
}

function MetaTile({ label, value, sub }) {
	return (
		<div
			className="
        rounded-lg
        border
        border-quaternary/60
        bg-quaternary/15
        px-3.5
        py-2.5
        transition-colors
        hover:bg-quaternary/25
      ">
			<p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-secondary/70">{label}</p>
			<p className="mt-1 truncate text-[13px] font-semibold text-primary">{value}</p>
			{sub && <p className="mt-0.5 truncate text-[11px] text-secondary">{sub}</p>}
		</div>
	);
}
