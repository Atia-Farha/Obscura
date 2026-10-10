'use client';

import { useState } from 'react';
import Image from 'next/image';
import useSWR from 'swr';
import { toast } from 'sonner';
import { CheckCircle2, Clock, Copy, ExternalLink, RefreshCw, ShieldOff, XCircle } from 'lucide-react';
import { APP_BASE_URL } from '../../../lib/env';
import { formatBytes } from '../../../lib/format';
import { formatErrorMessage } from '../../../lib/formatError';
import { revokeShare } from '../../../lib/shares';
import { formatRelativeTime } from '../../../lib/time';
import { useTier } from '../../../lib/useTier';
import { useSession } from '../../../lib/auth-client';
import Spinner from '../../../components/ui/Spinner';

function buildShareLink(shareId) {
	return `${APP_BASE_URL}/s/${shareId}`;
}

function StatusBadge({ status }) {
	const map = {
		ACTIVE: { label: 'Active', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' },
		UPLOADING: { label: 'Uploading', cls: 'bg-blue-500/15 text-blue-400 border-blue-500/25' },
		EXPIRED: { label: 'Expired', cls: 'bg-secondary/15 text-secondary border-quaternary/50' },
		EXHAUSTED: { label: 'Exhausted', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/25' },
		REVOKED: { label: 'Revoked', cls: 'bg-red-500/15 text-red-400 border-red-500/25' },
		FAILED: { label: 'Failed', cls: 'bg-red-500/15 text-red-400 border-red-500/25' },
	};
	const { label, cls } = map[status] ?? { label: status, cls: 'bg-quaternary/20 text-secondary border-quaternary/40' };
	return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${cls}`}>{label}</span>;
}

function ShareCard({ share, onRevoke, isRevoking }) {
	const [copied, setCopied] = useState(false);
	const shortId = share.id?.slice(0, 8) ?? '—';
	const isActive = share.status === 'ACTIVE';
	const shareLink = buildShareLink(share.id);

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(shareLink);
			setCopied(true);
			toast.success('Link path copied!');
			setTimeout(() => setCopied(false), 2500);
		} catch {
			toast.error('Could not copy. Please copy the link manually.');
		}
	};

	return (
		<article className="relative overflow-hidden rounded-2xl border border-quaternary/70 bg-gradient-to-br from-quaternary/30 via-quaternary/15 to-quaternary/20 backdrop-blur-sm transition-all duration-500 hover:border-quaternary">
			<div className="p-4 sm:p-5">
				<div className="flex flex-wrap items-start justify-between gap-3">
					<div className="min-w-0">
						<div className="flex flex-wrap items-center gap-2">
							<h2 className="font-bricolage text-[15px] font-semibold tracking-tight text-primary">Share #{shortId}</h2>
							<StatusBadge status={share.status} />
						</div>
						<p className="mt-1 text-[11px] text-secondary">
							{share.fileCount ?? '?'} file{share.fileCount !== 1 ? 's' : ''} · {share.objectSize ? formatBytes(Number(share.objectSize)) : '—'}
						</p>
					</div>

					<div className="flex shrink-0 items-center gap-1.5">
						<button type="button" onClick={handleCopy} title="Copy link path" className="flex h-8 items-center gap-1.5 rounded-lg border border-quaternary bg-quaternary/30 px-2.5 text-[11px] font-medium text-secondary transition-colors duration-500 hover:bg-quaternary/60 hover:text-primary">
							{copied ? <CheckCircle2 size={12} className="text-emerald-400" /> : <Copy size={12} />}
							{copied ? 'Copied' : 'Copy'}
						</button>
						<a href={shareLink} target="_blank" rel="noopener noreferrer" title="Open share page" className="flex h-8 w-8 items-center justify-center rounded-lg border border-quaternary bg-quaternary/30 text-secondary transition-colors duration-500 hover:border-tertiary/40 hover:bg-quaternary/60 hover:text-tertiary">
							<ExternalLink size={12} />
						</a>
						{isActive && (
							<button type="button" onClick={() => onRevoke(share.id)} disabled={isRevoking} title="Revoke this link" className="flex h-8 items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 text-[11px] font-medium text-red-400 transition-all duration-500 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50">
								{isRevoking ? <Spinner size="sm" /> : <ShieldOff size={12} />}
								{isRevoking ? 'Revoking…' : 'Revoke'}
							</button>
						)}
					</div>
				</div>

				<div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-secondary">
					<span className="flex items-center gap-1">
						<CheckCircle2 size={11} className="text-tertiary/70" />
						{share.usedCount ?? 0} / {share.maxUses == null ? '∞' : share.maxUses} uses
					</span>

					{share.expiresAt && (
						<span className="flex items-center gap-1">
							<Clock size={11} className="text-tertiary/70" />
							Expires {formatRelativeTime(share.expiresAt)}
						</span>
					)}

					{(share.activatedAt || share.createdAt) && <span className="text-secondary/60">{share.activatedAt ? `Activated ${formatRelativeTime(share.activatedAt)}` : `Created ${formatRelativeTime(share.createdAt)}`}</span>}

					{share.status === 'REVOKED' && share.revokedAt && <span className="text-red-400/80">Revoked {formatRelativeTime(share.revokedAt)}</span>}
				</div>
			</div>
		</article>
	);
}

export default function SharedPage() {
	const [revokingId, setRevokingId] = useState(null);
	const { data: session } = useSession();

	const swrKey = session?.user ? '/api/v1/shares' : null;
	const { data, error, isLoading, mutate } = useSWR(swrKey);

	const shares = Array.isArray(data) ? data : [];

	const { tier, isPro, maxActiveShares, isLoading: tierLoading } = useTier();
	const activeCount = shares.filter((s) => s.status === 'ACTIVE' || s.status === 'UPLOADING').length;
	const atActiveLimit = activeCount >= maxActiveShares;

	const handleRevoke = async (shareId) => {
		setRevokingId(shareId);
		try {
			await mutate(
				async (current) => {
					await revokeShare(shareId);
					const list = Array.isArray(current) ? current : [];
					return list.map((s) => (s.id === shareId ? { ...s, status: 'REVOKED' } : s));
				},
				{ revalidate: true },
			);
			toast.success('Share link revoked. Recipients can no longer access it.');
		} catch (err) {
			toast.error(formatErrorMessage(err, 'Could not revoke share.'));
		} finally {
			setRevokingId(null);
		}
	};

	return (
		<div className="space-y-6">
			<header className="flex items-start justify-between gap-4">
				<div className="space-y-1">
					<h1 className="font-bricolage text-[22px] font-bold tracking-tight text-tertiary sm:text-2xl">Past Shares</h1>
					<p className="text-[12px] text-secondary sm:text-sm">Files you have shared and links you have sent.</p>
					{!tierLoading && (
						<p className="text-[11px] text-secondary">
							Plan: <span className={isPro ? 'font-semibold text-tertiary' : 'font-medium text-primary'}>{tier}</span>
							<span className="mx-1.5 text-secondary/50">·</span>
							<span className={atActiveLimit ? 'font-semibold text-red-400' : ''}>
								{activeCount} / {maxActiveShares} active
							</span>
						</p>
					)}
				</div>

				<button type="button" onClick={() => mutate()} disabled={isLoading} title="Refresh list" className="flex h-9 w-9 items-center justify-center rounded-lg border border-quaternary bg-quaternary/20 text-secondary transition-colors duration-500 hover:bg-quaternary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50">
					<RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
				</button>
			</header>

			{isLoading && (
				<div className="space-y-3">
					{[1, 2, 3].map((i) => (
						<div key={i} className="h-[90px] animate-pulse rounded-2xl border border-quaternary/40 bg-quaternary/15" />
					))}
				</div>
			)}

			{!isLoading && error && (
				<section className="flex flex-col items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-12 text-center">
					<XCircle size={28} className="text-red-400" />
					<p className="text-[13px] font-semibold text-primary">Failed to load shares</p>
					<p className="text-[11px] text-secondary">{formatErrorMessage(error, 'An unexpected error occurred.')}</p>
					<button type="button" onClick={() => mutate()} className="mt-1 flex items-center gap-2 rounded-lg border border-quaternary bg-quaternary/30 px-4 py-2 text-[12px] font-medium text-primary transition-colors duration-500 hover:bg-quaternary/50">
						<RefreshCw size={12} />
						Retry
					</button>
				</section>
			)}

			{!isLoading && !error && shares.length === 0 && (
				<section className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-quaternary bg-quaternary/10 px-6 py-16 text-center">
					<div className="relative h-12 w-12 opacity-50">
						<Image src="/icons/icon.svg" alt="Obscura" width={48} height={48} className="h-full w-full object-contain" />
					</div>
					<p className="text-[13px] font-medium text-primary sm:text-sm">No shared links yet</p>
					<p className="text-[11px] text-secondary sm:text-xs">Generated links will appear here once you start sharing.</p>
				</section>
			)}

			{!isLoading && !error && shares.length > 0 && (
				<div className="space-y-3">
					{shares.map((share) => (
						<ShareCard key={share.id} share={share} onRevoke={handleRevoke} isRevoking={revokingId === share.id} />
					))}
				</div>
			)}
		</div>
	);
}
