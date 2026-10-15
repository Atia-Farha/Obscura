'use client';

import { useState } from 'react';
import Image from 'next/image';
import useSWR from 'swr';
import { toast } from 'sonner';
import { CheckCircle2, Clock, Link2, RefreshCw, ShieldOff, XCircle } from 'lucide-react';
import { formatBytes } from '../../../lib/format';
import { formatErrorMessage } from '../../../lib/formatError';
import { revokeShare } from '../../../lib/shares';
import { formatRelativeTime, isPast } from '../../../lib/time';
import { useTier } from '../../../lib/useTier';
import { useSession } from '../../../lib/auth-client';
import Spinner from '../../../components/ui/Spinner';

const STATUS_META = {
	ACTIVE: { label: 'Active', dot: 'bg-emerald-400', text: 'text-emerald-400' },
	UPLOADING: { label: 'Uploading', dot: 'bg-blue-400', text: 'text-blue-400' },
	EXPIRED: { label: 'Expired', dot: 'bg-secondary', text: 'text-secondary' },
	EXHAUSTED: { label: 'Exhausted', dot: 'bg-amber-400', text: 'text-amber-400' },
	REVOKED: { label: 'Revoked', dot: 'bg-red-400', text: 'text-red-400' },
	FAILED: { label: 'Failed', dot: 'bg-red-400', text: 'text-red-400' },
};

const FILTER_TABS = [
	{ key: 'ALL', label: 'All' },
	{ key: 'ACTIVE', label: STATUS_META.ACTIVE.label },
	{ key: 'UPLOADING', label: STATUS_META.UPLOADING.label },
	{ key: 'EXPIRED', label: STATUS_META.EXPIRED.label },
	{ key: 'EXHAUSTED', label: STATUS_META.EXHAUSTED.label },
	{ key: 'REVOKED', label: STATUS_META.REVOKED.label },
	{ key: 'FAILED', label: STATUS_META.FAILED.label },
];

function StatusBadge({ status }) {
	const meta = STATUS_META[status] ?? { label: status, dot: 'bg-secondary', text: 'text-secondary' };
	return (
		<span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${meta.text}`}>
			<span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
			{meta.label}
		</span>
	);
}

function ShareCard({ share, onRevoke, isRevoking }) {
	const shortId = share.id?.slice(0, 8) ?? '—';
	const canRevoke = share.status === 'ACTIVE' || share.status === 'UPLOADING';
	const isRevoked = share.status === 'REVOKED';
	const isFailed = share.status === 'FAILED';

	return (
		<article className={`group relative rounded-xl border bg-quaternary/[0.06] p-4 transition-all duration-500 sm:p-5 ${isRevoked || isFailed ? 'border-quaternary/40 opacity-80' : 'border-quaternary/50 hover:border-quaternary/80'}`}>
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div className="flex min-w-0 items-start gap-3.5">
					<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-quaternary/60 bg-quaternary/30 text-secondary">
						<Link2 size={15} strokeWidth={2.25} />
					</div>

					<div className="min-w-0 flex-1">
						<div className="flex flex-wrap items-center gap-2">
							<h2 className="font-bricolage text-[14.5px] font-semibold tracking-tight text-primary">Share #{shortId}</h2>
							<StatusBadge status={share.status} />
						</div>
						<p className="mt-1 text-[12px] text-secondary">
							<span className="text-primary">
								{share.fileCount ?? '?'} file{share.fileCount !== 1 ? 's' : ''}
							</span>
							<span className="mx-1.5 text-secondary/50">·</span>
							<span>{share.objectSize ? formatBytes(Number(share.objectSize)) : '—'}</span>
						</p>
					</div>
				</div>

				{canRevoke && (
					<button type="button" onClick={() => onRevoke(share.id)} disabled={isRevoking} title={share.status === 'UPLOADING' ? 'Cancel this upload' : 'Revoke this link'} className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-red-500/25 bg-red-500/[0.08] px-3 text-[11.5px] font-medium text-red-400 transition-all duration-500 hover:border-red-500/40 hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-50">
						{isRevoking ? <Spinner size="sm" /> : <ShieldOff size={12} />}
						{isRevoking ? (share.status === 'UPLOADING' ? 'Cancelling…' : 'Revoking…') : share.status === 'UPLOADING' ? 'Cancel' : 'Revoke'}
					</button>
				)}
			</div>

			<div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-quaternary/40 pt-3 text-[11.5px] text-secondary">
				<span className="flex items-center gap-1.5">
					<CheckCircle2 size={12} className="text-tertiary/80" />
					{share.usedCount ?? 0} / {share.maxUses == null ? '∞' : share.maxUses} uses
				</span>

				{share.status === 'ACTIVE' && share.expiresAt && !isPast(share.expiresAt) && (
					<span className="flex items-center gap-1.5">
						<Clock size={12} className="text-tertiary/80" />
						Expires {formatRelativeTime(share.expiresAt)}
					</span>
				)}

				{(share.status === 'EXPIRED' || (share.status === 'ACTIVE' && isPast(share.expiresAt))) && (
					<span className="flex items-center gap-1.5 text-red-400">
						<Clock size={12} className="text-red-400/80" />
						Expired {share.expiresAt ? formatRelativeTime(share.expiresAt) : ''}
					</span>
				)}

				{share.status === 'EXHAUSTED' &&
					(() => {
						const exhaustedAt = share.exhaustedAt ?? (share.expiresAt && isPast(share.expiresAt) ? share.expiresAt : (share.activatedAt ?? share.createdAt));
						return (
							<span className="flex items-center gap-1.5 text-amber-400">
								<Clock size={12} className="text-amber-400/80" />
								Exhausted {exhaustedAt ? formatRelativeTime(exhaustedAt) : ''}
							</span>
						);
					})()}

				{(share.activatedAt || share.createdAt) && <span className="text-secondary/70">{share.activatedAt ? `Activated ${formatRelativeTime(share.activatedAt)}` : `Created ${formatRelativeTime(share.createdAt)}`}</span>}

				{share.status === 'REVOKED' && share.revokedAt && <span className="text-red-400/80">Revoked {formatRelativeTime(share.revokedAt)}</span>}
			</div>
		</article>
	);
}

export default function SharedPage() {
	const [revokingId, setRevokingId] = useState(null);
	const [activeFilter, setActiveFilter] = useState('ALL');
	const { data: session } = useSession();

	const swrKey = session?.user ? '/api/v1/shares' : null;
	const { data, error, isLoading, isValidating, mutate } = useSWR(swrKey);
	const isRefreshing = isLoading || isValidating;

	const shares = Array.isArray(data) ? data : [];

	const { tier, isPro, maxActiveShares, isLoading: tierLoading } = useTier();
	const activeCount = shares.filter((s) => s.status === 'ACTIVE' || s.status === 'UPLOADING').length;
	const atActiveLimit = activeCount >= maxActiveShares;

	const statusCounts = shares.reduce((acc, s) => {
		if (s.status) acc[s.status] = (acc[s.status] ?? 0) + 1;
		return acc;
	}, {});

	const filteredShares = activeFilter === 'ALL' ? shares : shares.filter((s) => s.status === activeFilter);
	const activeFilterLabel = FILTER_TABS.find((t) => t.key === activeFilter)?.label ?? 'All';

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
				<div className="space-y-2">
					<div>
						<h1 className="font-bricolage text-[20px] font-semibold tracking-tight text-primary sm:text-[22px]">Past Shares</h1>
						<p className="mt-1 text-[12.5px] text-secondary">Files you have shared and links you have sent.</p>
					</div>

					{!tierLoading && (
						<div className="inline-flex items-center divide-x divide-quaternary/50 rounded-lg border border-quaternary/50 bg-quaternary/[0.06] text-[11.5px]">
							<div className="flex items-center gap-1.5 px-2.5 py-1.5">
								<span className="text-secondary/70">Plan</span>
								<span className={isPro ? 'font-semibold text-tertiary' : 'font-medium text-primary'}>{tier}</span>
							</div>
							<div className="flex items-center gap-1.5 px-2.5 py-1.5">
								<span className="text-secondary/70">Active</span>
								<span className={atActiveLimit ? 'font-semibold text-red-400' : 'font-medium text-primary'}>
									{activeCount} <span className="text-secondary/60">/ {maxActiveShares}</span>
								</span>
							</div>
						</div>
					)}
				</div>

				<button type="button" onClick={() => mutate()} disabled={isRefreshing} title="Refresh list" aria-label="Refresh list" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-quaternary/60 bg-quaternary/20 text-secondary transition-all duration-500 hover:border-tertiary/40 hover:bg-quaternary/40 hover:text-tertiary disabled:cursor-not-allowed disabled:opacity-50">
					<RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} strokeWidth={2.25} />
				</button>
			</header>

			{isLoading && (
				<div className="space-y-3">
					{[1, 2, 3].map((i) => (
						<div key={i} className="h-[108px] animate-pulse rounded-xl border border-quaternary/40 bg-quaternary/[0.04]" />
					))}
				</div>
			)}

			{!isLoading && error && (
				<section className="flex flex-col items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.04] px-6 py-12 text-center">
					<div className="flex h-10 w-10 items-center justify-center rounded-full border border-red-500/25 bg-red-500/10">
						<XCircle size={18} className="text-red-400" />
					</div>
					<div>
						<p className="text-[13.5px] font-semibold text-primary">Failed to load shares</p>
						<p className="mt-1 text-[12px] text-secondary">{formatErrorMessage(error, 'An unexpected error occurred.')}</p>
					</div>
					<button type="button" onClick={() => mutate()} className="mt-1 flex items-center gap-1.5 rounded-lg border border-quaternary/60 bg-quaternary/30 px-3.5 py-2 text-[12px] font-medium text-primary transition-all duration-500 hover:border-quaternary hover:bg-quaternary/50">
						<RefreshCw size={12} />
						Retry
					</button>
				</section>
			)}

			{!isLoading && !error && shares.length === 0 && (
				<section className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-quaternary/50 bg-quaternary/[0.04] px-6 py-16 text-center">
					<div className="flex h-12 w-12 items-center justify-center rounded-xl border border-quaternary/60 bg-quaternary/30">
						<Image src="/icons/icon.svg" alt="Obscura" width={26} height={26} className="opacity-70" />
					</div>
					<div>
						<p className="text-[14px] font-medium text-primary">No shared links yet</p>
						<p className="mt-1 text-[12px] text-secondary">Generated links will appear here once you start sharing.</p>
					</div>
				</section>
			)}

			{!isLoading && !error && shares.length > 0 && (
				<>
					<div role="tablist" aria-label="Filter shares by status" className="-mx-1 flex flex-nowrap items-center gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
						{FILTER_TABS.map((tab) => {
							const isActive = activeFilter === tab.key;
							const count = tab.key === 'ALL' ? shares.length : (statusCounts[tab.key] ?? 0);
							const isDisabled = tab.key !== 'ALL' && count === 0;
							return (
								<button key={tab.key} type="button" role="tab" aria-selected={isActive} aria-controls="shared-list" disabled={isDisabled} onClick={() => setActiveFilter(tab.key)} className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-all duration-500 ${isActive ? 'border-tertiary/40 bg-tertiary/10 text-tertiary' : 'border-quaternary/50 bg-quaternary/[0.04] text-secondary hover:border-quaternary/80 hover:bg-quaternary/[0.12] hover:text-primary'} disabled:cursor-not-allowed disabled:opacity-50`}>
									<span className="font-bricolage tabular-nums">{tab.label}</span>
									<span className={`rounded-full px-1.5 py-px text-[10px] font-bold tabular-nums ${isActive ? 'bg-tertiary/15 text-tertiary' : 'bg-quaternary/30 text-secondary/80'}`}>{count}</span>
								</button>
							);
						})}
					</div>

					{filteredShares.length === 0 ? (
						<section className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-quaternary/50 bg-quaternary/[0.04] px-6 py-12 text-center">
							<p className="text-[13.5px] font-semibold text-primary">No {activeFilterLabel.toLowerCase()} shares</p>
							<p className="text-[12px] text-secondary">No links match this filter right now.</p>
							<button type="button" onClick={() => setActiveFilter('ALL')} className="mt-1 flex items-center gap-1.5 rounded-lg border border-quaternary/60 bg-quaternary/30 px-3.5 py-2 text-[12px] font-medium text-primary transition-all duration-500 hover:border-quaternary hover:bg-quaternary/50">
								Show all shares
							</button>
						</section>
					) : (
						<div id="shared-list" className="space-y-2.5">
							{filteredShares.map((share) => (
								<ShareCard key={share.id} share={share} onRevoke={handleRevoke} isRevoking={revokingId === share.id} />
							))}
						</div>
					)}
				</>
			)}
		</div>
	);
}
