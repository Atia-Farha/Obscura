'use client';

import Link from 'next/link';
import useSWR from 'swr';
import { toast } from 'sonner';
import { useState } from 'react';
import { Activity, ArrowRight, ArrowUpRight, Download, FolderClock, HardDrive, Lock, Plus, ShieldOff, Sparkles, Zap } from 'lucide-react';

import { useSession } from '../../lib/auth-client';
import { formatBytes } from '../../lib/format';
import { formatErrorMessage } from '../../lib/formatError';
import { revokeShare } from '../../lib/shares';
import { createCheckoutSession } from '../../lib/subscriptions';
import { formatRelativeTime } from '../../lib/time';
import { useTier } from '../../lib/useTier';
import { useIsClient } from '../../lib/useIsClient';
import { Card } from '../ui/Card';
import PageLoader from '../ui/PageLoader';
import Spinner from '../ui/Spinner';

function timeUntilExpiry(expiresAt, status) {
	if (status === 'REVOKED' || status === 'EXHAUSTED' || status === 'FAILED') {
		return { label: '—', urgent: false };
	}
	if (!expiresAt) return { label: '—', urgent: false };
	const ms = new Date(expiresAt).getTime() - Date.now();
	if (Number.isNaN(ms)) return { label: '—', urgent: false };
	if (ms <= 0 || status === 'EXPIRED') return { label: 'Expired', urgent: true };
	const hrs = Math.floor(ms / 3_600_000);
	if (hrs < 1) return { label: `${Math.max(0, Math.floor(ms / 60_000))}m left`, urgent: true };
	if (hrs < 24) return { label: `${hrs}h left`, urgent: false };
	const days = Math.floor(hrs / 24);
	return { label: `${days}d left`, urgent: false };
}

function UpgradeBanner() {
	const [loading, setLoading] = useState(false);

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
		<div className="relative overflow-hidden rounded-xl border border-tertiary/30 bg-tertiary/[0.05] px-5 py-4">
			<div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-tertiary/50 to-transparent" />
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex items-start gap-3">
					<span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-tertiary/30 bg-tertiary/10 text-tertiary">
						<Sparkles size={13} strokeWidth={2} />
					</span>
					<div>
						<p className="text-[13px] font-semibold text-primary">You&apos;ve reached your share limit</p>
						<p className="mt-0.5 text-[12px] text-secondary">Upgrade to PRO for 25 active shares, 2 GB uploads, and 7-day expiry.</p>
					</div>
				</div>
				<div className="flex shrink-0 items-center gap-2 sm:ml-4">
					<Link href="/dashboard/settings?tab=subscription" className="text-[12px] font-semibold text-secondary hover:text-primary transition-colors duration-300">
						See plans
					</Link>
					<button type="button" onClick={handleUpgrade} disabled={loading} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-tertiary px-4 text-[12px] font-semibold text-background shadow-[0_0_18px_rgba(242,174,112,0.3)] transition-all duration-500 hover:bg-tertiary/90 hover:shadow-[0_0_24px_rgba(242,174,112,0.4)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60">
						{loading ? <Spinner size="sm" /> : <Sparkles size={12} strokeWidth={2} />}
						{loading ? 'Redirecting…' : 'Upgrade to PRO'}
					</button>
				</div>
			</div>
		</div>
	);
}

export default function OverviewClient() {
	const mounted = useIsClient();
	const { data: session, isPending: sessionLoading } = useSession();
	const { tier, maxActiveShares, maxShareSize } = useTier();
	const { data: sharesData, isLoading: sharesLoading, mutate } = useSWR(session?.user ? '/api/v1/shares' : null);
	const [revokingId, setRevokingId] = useState(null);

	const shares = Array.isArray(sharesData) ? sharesData : [];
	const activeShares = shares.filter((s) => s.status === 'ACTIVE' || s.status === 'UPLOADING');
	const activeCount = activeShares.length;
	const totalDownloads = shares.reduce((acc, s) => acc + (s.usedCount || 0), 0);
	const activeStorage = activeShares.reduce((acc, s) => acc + (Number(s.objectSize) || 0), 0);
	const recentShares = shares.slice(0, 5);
	const atQuotaLimit = activeCount >= maxActiveShares;
	const usagePercent = Math.min(100, (activeCount / maxActiveShares) * 100);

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
			toast.success('Share link revoked.');
		} catch (err) {
			toast.error(formatErrorMessage(err, 'Could not revoke share.'));
		} finally {
			setRevokingId(null);
		}
	};

	if (!mounted || (sessionLoading && !session)) {
		return <PageLoader label="Loading dashboard…" />;
	}

	const userName = session?.user?.name || 'there';
	const firstName = userName.split(' ')[0];

	return (
		<div className="space-y-8">
			{/* Upgrade Banner */}
			{tier === 'FREE' && atQuotaLimit && <UpgradeBanner />}
			{/* Page Header */}
			<header className="flex flex-col gap-4 border-b border-quaternary/60 pb-6 sm:flex-row sm:items-end sm:justify-between">
				<div className="space-y-2">
					<h1 className="font-bricolage text-[26px] font-bold tracking-tight text-tertiary sm:text-[30px]">
						Good {greetingForNow()}, {firstName}!
					</h1>
					<p className="text-[12px] text-secondary sm:text-sm">A live snapshot of your encrypted share activity, capacity, and security posture.</p>
				</div>

				<div className="flex shrink-0 items-center gap-2">
					<Link href="/dashboard/shared" className="btn-secondary hover:!border-tertiary/40 hover:!text-tertiary [&_svg]:hover:!text-tertiary">
						View All Shares
					</Link>
					<Link href="/dashboard/share" className="btn-primary">
						<Plus size={14} strokeWidth={2.25} />
						New Share
					</Link>
				</div>
			</header>
			{/* KPI Grid */}
			<section aria-label="Key metrics" className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-quaternary/60 bg-quaternary/40 sm:grid-cols-2 xl:grid-cols-4">
				<KpiTile icon={Sparkles} label="Plan" value={tier} hint={tier === 'FREE' ? 'Upgrade for more capacity' : 'Subscription active'} accent />
				<KpiTile icon={Zap} label="Active Shares" value={activeCount} denominator={maxActiveShares} hint={atQuotaLimit ? 'Quota reached' : `${maxActiveShares - activeCount} available`} hintTone={atQuotaLimit ? 'warning' : 'muted'} />
				<KpiTile icon={HardDrive} label="Active Volume" value={formatBytes(activeStorage)} hint={`Up to ${formatBytes(maxShareSize)} per share`} />
				<KpiTile icon={Download} label="Total Downloads" value={totalDownloads.toLocaleString()} hint="Lifetime across all links" />
			</section>
			{/* Capacity + Quick Action */}
			<section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
				<Card className="p-6 xl:col-span-1">
					<div className="flex items-start justify-between gap-4">
						<div className="space-y-1.5">
							<span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-tertiary/80">Capacity</span>
							<h2 className="font-bricolage text-[18px] font-semibold tracking-tight text-primary">Active Link Usage</h2>
							<p className="max-w-md text-[12.5px] leading-relaxed text-secondary">
								Your <span className="text-primary">{tier}</span> plan permits up to {maxActiveShares} simultaneous active share links.
							</p>
						</div>
					</div>

					<div className="mt-6 space-y-2.5">
						<div className="flex items-baseline justify-between">
							<span className="font-bricolage text-[28px] font-semibold tracking-tight text-primary">{activeCount}</span>
							<span className="text-[12px] font-medium text-secondary">of {maxActiveShares}</span>
						</div>
						<div className="h-1.5 w-full overflow-hidden rounded-full bg-quaternary/60">
							<div className={`h-full rounded-full transition-all duration-500 ${atQuotaLimit ? 'bg-red-400' : 'bg-tertiary'}`} style={{ width: `${usagePercent}%` }} />
						</div>
						{tier === 'FREE' && <p className="pt-1 text-[11.5px] leading-relaxed text-secondary/80">Upgrade to PRO or ULTRA for more active sharing links, larger file uploads, and extended expiration periods.</p>}
						{tier === 'PRO' && <p className="pt-1 text-[11.5px] leading-relaxed text-secondary/80">Upgrade to ULTRA for more active sharing links, larger file uploads, and extended expiration periods.</p>}
					</div>
				</Card>

				<Card className="p-6 xl:col-span-2">
					<div className="flex h-full flex-col justify-between gap-6">
						<div className="space-y-3">
							<div className="inline-flex items-center gap-2 rounded-md border border-tertiary/30 bg-tertiary/10 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-tertiary">
								<Lock size={11} strokeWidth={2.25} />
								End-to-End Encrypted
							</div>
							<h2 className="font-bricolage text-[22px] font-semibold tracking-tight text-primary sm:text-[24px]">Send a file that the server cannot read.</h2>
							<p className="max-w-xl text-[13.5px] leading-relaxed text-secondary">Encryption happens locally. Keys live in URL fragments and never traverse the server. We cannot read your files even if we wanted to.</p>
						</div>

						<div className="flex flex-wrap items-center gap-3">
							<Link href="/dashboard/share" className="btn-primary">
								Start Encrypted Share
								<ArrowRight size={14} strokeWidth={2.25} />
							</Link>
							<Link href="/dashboard/shared" className="btn-secondary hover:!border-tertiary/40 hover:!text-tertiary [&_svg]:hover:!text-tertiary">
								Browse All Shares
								<ArrowUpRight size={14} strokeWidth={2.25} />
							</Link>
						</div>
					</div>
				</Card>
			</section>
			{/* Recent Shares Table */}
			<Card className="overflow-hidden p-0">
				<div className="flex items-center justify-between gap-4 border-b border-quaternary/60 px-6 py-5">
					<div className="space-y-1.5">
						<span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-tertiary/80">Activity</span>
						<h2 className="font-bricolage text-[17px] font-semibold tracking-tight text-primary sm:text-[18px]">Recent Shares</h2>
						<p className="text-[12.5px] leading-relaxed text-secondary">Your five most recent encrypted links and their live status.</p>
					</div>
					<Link href="/dashboard/shared" className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-tertiary transition-colors duration-500 hover:text-tertiary/80">
						View All
						<ArrowRight size={13} strokeWidth={2.25} />
					</Link>
				</div>

				{sharesLoading && (
					<div className="divide-y divide-quaternary/40">
						{[1, 2, 3].map((i) => (
							<div key={i} className="h-14 animate-pulse bg-quaternary/10" />
						))}
					</div>
				)}

				{!sharesLoading && recentShares.length === 0 && (
					<div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
						<div className="flex h-10 w-10 items-center justify-center rounded-lg border border-quaternary/80 bg-quaternary/20 text-secondary">
							<FolderClock size={18} strokeWidth={1.75} />
						</div>
						<div className="space-y-1">
							<p className="text-[13.5px] font-semibold text-primary">No shares created yet</p>
							<p className="text-[12px] text-secondary">Create your first encrypted share link to start sending files securely.</p>
						</div>
						<Link href="/dashboard/share" className="btn-primary mt-2 !h-9 !px-3.5 !text-[12px]">
							<Plus size={13} strokeWidth={2.25} />
							Create Share Link
						</Link>
					</div>
				)}

				{!sharesLoading && recentShares.length > 0 && (
					<div className="overflow-x-auto">
						<table className="w-full min-w-[640px] border-collapse text-left">
							<thead>
								<tr className="border-b border-quaternary/40 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-secondary/80">
									<th scope="col" className="px-6 py-3 font-semibold">
										Share
									</th>
									<th scope="col" className="px-4 py-3 font-semibold">
										Status
									</th>
									<th scope="col" className="px-4 py-3 font-semibold">
										Files
									</th>
									<th scope="col" className="px-4 py-3 font-semibold">
										Size
									</th>
									<th scope="col" className="px-4 py-3 font-semibold">
										Uses
									</th>
									<th scope="col" className="px-4 py-3 font-semibold">
										Expires
									</th>
									<th scope="col" className="px-6 py-3 text-right font-semibold">
										Actions
									</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-quaternary/30">
								{recentShares.map((share) => (
									<OverviewShareRow key={share.id} share={share} onRevoke={handleRevoke} isRevoking={revokingId === share.id} />
								))}
							</tbody>
						</table>
					</div>
				)}
			</Card>{' '}
		</div>
	);
}

function greetingForNow() {
	const h = new Date().getHours();
	if (h < 5) return 'evening';
	if (h < 12) return 'morning';
	if (h < 18) return 'afternoon';
	return 'evening';
}

function KpiTile({ icon: Icon, label, value, denominator, hint, hintTone = 'muted', accent = false }) {
	const toneRing = accent ? 'border-tertiary/40' : 'border-transparent';
	const valueColor = accent ? 'text-tertiary' : 'text-primary';
	const hintColor = hintTone === 'warning' ? 'text-red-400' : 'text-secondary';

	return (
		<div className={`relative bg-background/70 p-5 transition-colors duration-500 hover:bg-quaternary/20 ${toneRing}`}>
			<div className="flex items-center justify-between gap-2">
				<div className="flex items-center gap-2">
					<span className="flex h-7 w-7 items-center justify-center rounded-md border border-quaternary/80 bg-quaternary/25 text-secondary">
						<Icon size={13} strokeWidth={2} />
					</span>
					<span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-secondary">{label}</span>
				</div>
			</div>

			<div className="mt-4 flex items-baseline gap-2">
				<span className={`font-bricolage text-[28px] font-semibold leading-none tracking-tight ${valueColor}`}>{value}</span>
				{typeof denominator !== 'undefined' && <span className="text-[13px] font-medium text-secondary">/ {denominator}</span>}
			</div>

			{hint && <p className={`mt-2 text-[11.5px] font-medium ${hintColor}`}>{hint}</p>}
		</div>
	);
}

function StatusBadge({ status }) {
	const styles = {
		ACTIVE: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
		UPLOADING: 'border-sky-500/30 bg-sky-500/10 text-sky-400',
		REVOKED: 'border-red-500/30 bg-red-500/10 text-red-400',
		EXPIRED: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
	};
	const dot = {
		ACTIVE: 'bg-emerald-400',
		UPLOADING: 'bg-sky-400 animate-pulse',
		REVOKED: 'bg-red-400',
		EXPIRED: 'bg-amber-400',
	};
	const cls = styles[status] || 'border-quaternary bg-quaternary/20 text-secondary';
	const dotCls = dot[status] || 'bg-secondary';

	return (
		<span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] ${cls}`}>
			<span className={`h-1.5 w-1.5 rounded-full ${dotCls}`} />
			{status}
		</span>
	);
}

function OverviewShareRow({ share, onRevoke, isRevoking }) {
	const shortId = share.id?.slice(0, 8) ?? '—';
	const fileCount = share.fileCount ?? 0;
	const canRevoke = share.status === 'ACTIVE' || share.status === 'UPLOADING';
	const expiry = timeUntilExpiry(share.expiresAt, share.status);

	return (
		<tr className="group transition-colors duration-500 hover:bg-quaternary/15">
			<td className="px-6 py-3.5">
				<div className="flex items-center gap-3">
					<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-quaternary/80 bg-quaternary/20 text-secondary">
						<Activity size={13} strokeWidth={2} />
					</div>
					<div className="min-w-0 space-y-0.5">
						<p className="truncate font-mono text-[12.5px] font-semibold text-primary">Share #{shortId}</p>
						<p className="truncate text-[11px] text-secondary">{formatRelativeTime(share.activatedAt || share.createdAt || share.expiresAt)}</p>
					</div>
				</div>
			</td>

			<td className="px-4 py-3.5">
				<StatusBadge status={share.status} />
			</td>

			<td className="px-4 py-3.5 text-[12.5px] font-medium text-primary">{fileCount}</td>

			<td className="px-4 py-3.5 text-[12.5px] font-medium text-secondary">{share.objectSize ? formatBytes(Number(share.objectSize)) : '—'}</td>

			<td className="px-4 py-3.5 text-[12.5px] font-medium text-primary">{share.usedCount ?? 0}</td>

			<td className="px-4 py-3.5 text-[12.5px] font-medium">
				<span className={expiry.urgent ? 'text-amber-400' : 'text-secondary'}>{expiry.label}</span>
			</td>

			<td className="px-6 py-3.5">
				<div className="flex items-center justify-end gap-1.5">
					{canRevoke && (
						<button type="button" onClick={() => onRevoke(share.id)} disabled={isRevoking} title={share.status === 'UPLOADING' ? 'Cancel this upload' : 'Revoke this share'} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-red-500/25 bg-red-500/5 px-2 text-[11px] font-semibold text-red-400 transition-colors duration-500 hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-50">
							{isRevoking ? <Spinner size="sm" /> : <ShieldOff size={11} />}
							{share.status === 'UPLOADING' ? 'Cancel' : 'Revoke'}
						</button>
					)}
				</div>
			</td>
		</tr>
	);
}
