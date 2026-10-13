'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { Download, FileText, KeyRound, Loader2, Lock, ShieldCheck, TriangleAlert, Unlock } from 'lucide-react';

import Logo from '../../../components/ui/Logo';
import { decodeCEK } from '../../../lib/crypto/keys';
import { fetchShare, consumeShareDownload, fetchShareDownloadUrl } from '../../../lib/download';
import { useDownloadShare } from '../../../lib/download/useDownloadShare';
import { formatBytes } from '../../../lib/format';
import { formatRelativeTime } from '../../../lib/time';

const emptySubscribe = () => () => {};
const useIsClient = () =>
	useSyncExternalStore(
		emptySubscribe,
		() => true,
		() => false,
	);

export default function SharePage() {
	const params = useParams();
	const shareId = params?.shareId;
	const isClient = useIsClient();

	const cekBase64 = useMemo(() => {
		if (!isClient || typeof window === 'undefined') return null;
		const raw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
		return raw || null;
	}, [isClient]);

	const [metadataState, setMetadataState] = useState({ status: 'loading', payload: null, error: null });
	const [downloadUrl, setDownloadUrl] = useState(null);
	const [grantToken, setGrantToken] = useState(null);
	const [objectSize, setObjectSize] = useState(0);
	const [fileCount, setFileCount] = useState(0);

	const { status: downloadStatus, bytesProcessed, totalBytes, result, error: downloadError, download, abort } = useDownloadShare();

	useEffect(() => {
		if (!shareId) return;

		let cancelled = false;

		(async () => {
			try {
				const data = await fetchShare(shareId);
				if (cancelled) return;

				setMetadataState({ status: 'ready', payload: data, error: null });
				setObjectSize(data.objectSize ?? 0);
				setFileCount(data.fileCount ?? 0);
			} catch (err) {
				if (cancelled) return;
				setMetadataState({ status: 'error', payload: null, error: err });
			}
		})();

		return () => {
			cancelled = true;
		};
	}, [shareId]);

	const handleStartDownload = async () => {
		if (!cekBase64) {
			toast.error('Missing decryption key in URL.');
			return;
		}

		try {
			let currentUrl = downloadUrl;

			if (!currentUrl) {
				const accessData = await consumeShareDownload(shareId);
				currentUrl = accessData.downloadUrl;
				setDownloadUrl(currentUrl);
				setGrantToken(accessData.grantToken ?? null);

				if (accessData.remainingUses !== undefined) {
					setMetadataState((prev) => ({
						...prev,
						payload: { ...prev.payload, remainingUses: accessData.remainingUses },
					}));
				}
			}

			if (!currentUrl) {
				toast.error('No download URL returned by server.');
				return;
			}

			const cekBytes = await decodeCEK(cekBase64);
			await download({ url: currentUrl, cekBytes });
		} catch (err) {
			toast.error(err?.message ?? 'Could not start download.');
		}
	};

	const handleRefreshUrl = async () => {
		if (!shareId || !grantToken) return;

		try {
			const data = await fetchShareDownloadUrl(shareId, grantToken);
			setDownloadUrl(data.downloadUrl ?? null);
			toast.success('Download link refreshed.');
		} catch (err) {
			toast.error(err?.message ?? 'Could not refresh download link.');
		}
	};

	const handleSave = () => {
		if (!result?.blob) return;

		const url = URL.createObjectURL(result.blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = result?.fileName ?? metadataState.payload?.suggestedName ?? 'shared-files.zip';

		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		URL.revokeObjectURL(url);
	};

	useEffect(() => {
		return () => abort();
	}, [abort]);

	if (!isClient || metadataState.status === 'loading') {
		return (
			<ScreenShell>
				<Panel>
					<PanelHeader>
						<HeroIcon>
							<Loader2 size={22} className="animate-spin text-tertiary" />
						</HeroIcon>
						<Eyebrow>Secure connection</Eyebrow>
						<Title>Looking up share</Title>
						<Subtitle>Connecting to Obscura.</Subtitle>
					</PanelHeader>
				</Panel>
			</ScreenShell>
		);
	}

	if (!cekBase64) {
		return <MissingKeyScreen />;
	}

	if (metadataState.status === 'error') {
		return <ShareErrorScreen error={metadataState.error} />;
	}

	const meta = metadataState.payload ?? {};
	const expiresInLabel = meta.expiresAt ? formatRelativeTime(meta.expiresAt) : null;

	return (
		<ScreenShell>
			<Panel>
				<PanelHeader>
					<HeroIcon>
						<Lock size={22} className="text-tertiary" strokeWidth={2.25} />
					</HeroIcon>
					<Eyebrow>End-to-end encrypted</Eyebrow>
					<Title>Encrypted files for you</Title>
					<Subtitle>
						<span className="text-primary">{fileCount > 1 ? `${fileCount} files` : fileCount === 1 ? '1 file' : 'Archive'}</span>
						<span className="mx-2 text-secondary/50">·</span>
						<span>{formatBytes(objectSize)}</span>
					</Subtitle>
				</PanelHeader>

				<MetaList>
					<MetaItem label="Expires" value={expiresInLabel ?? meta.expiresAt ?? '—'} />
					<MetaItem label="Uses remaining" value={meta.remainingUses ?? 'Unlimited'} />
				</MetaList>

				{downloadStatus === 'idle' && (
					<button type="button" onClick={handleStartDownload} className="btn-primary mt-6 w-full">
						<Unlock size={15} strokeWidth={2.25} />
						Decrypt
					</button>
				)}

				{downloadStatus === 'fetching' && (
					<button type="button" disabled className="btn-primary mt-6 w-full">
						<Loader2 size={15} className="animate-spin" />
						Preparing…
					</button>
				)}

				{(downloadStatus === 'streaming' || downloadStatus === 'finalizing') && (
					<div className="mt-6 space-y-3">
						<div className="flex items-center justify-between text-[11px] font-medium text-secondary">
							<span>{downloadStatus === 'streaming' ? 'Decrypting in your browser' : 'Finalizing'}</span>
							<span className="tabular-nums text-primary">
								{formatBytes(bytesProcessed)} {totalBytes > 0 ? `/ ${formatBytes(totalBytes)}` : ''}
							</span>
						</div>

						<div className="h-1 w-full overflow-hidden rounded-full bg-quaternary/50">
							<div className="h-full rounded-full bg-tertiary transition-[width] duration-500 ease-out" style={{ width: totalBytes > 0 ? `${Math.min(100, (bytesProcessed / totalBytes) * 100).toFixed(1)}%` : '0%' }} />
						</div>

						<button type="button" onClick={abort} className="btn-secondary mt-2 w-full">
							Cancel
						</button>
					</div>
				)}

				{downloadStatus === 'ready' && (
					<div className="mt-6 space-y-3">
						<div className="flex items-center gap-2.5 rounded-xl border border-tertiary/25 bg-tertiary/[0.08] px-4 py-3 text-[12.5px] text-primary">
							<div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-tertiary/15">
								<ShieldCheck size={13} className="text-tertiary" />
							</div>
							<span>Decryption complete. Files are ready to save.</span>
						</div>

						<button type="button" onClick={handleSave} className="btn-primary w-full">
							<Download size={15} strokeWidth={2.25} />
							Download
						</button>
					</div>
				)}

				{downloadStatus === 'error' && (
					<div className="mt-6 space-y-3">
						<Alert tone="danger" title="Decryption failed" description={downloadError?.message ?? 'Something went wrong while decrypting this share.'} />

						<button type="button" onClick={handleStartDownload} className="btn-secondary w-full">
							Try again
						</button>

						<button type="button" onClick={handleRefreshUrl} disabled={!grantToken} className="btn-secondary w-full">
							Refresh download link
						</button>
					</div>
				)}

				<Footnote>
					<ShieldCheck size={11} className="text-tertiary/80" />
					Decryption happens in your browser. The server never sees your files.
				</Footnote>
			</Panel>
		</ScreenShell>
	);
}

function ScreenShell({ children }) {
	return (
		<div className="flex min-h-screen flex-col bg-background">
			<div className="flex items-center px-5 pt-6 sm:px-8 sm:pt-7">
				<Link href="/" aria-label="Go to home" className="inline-flex items-center">
					<Logo size="lg" />
				</Link>
			</div>

			<div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8 sm:py-12">
				{children}
				<p className="mt-8 text-[11px] text-secondary/60">
					Secured by{' '}
					<Link href="/" className="transition-colors duration-300 hover:text-tertiary">
						Obscura
					</Link>
				</p>
			</div>
		</div>
	);
}

function Panel({ children }) {
	return <div className="w-full max-w-md rounded-2xl border border-quaternary/60 bg-quaternary/[0.08] p-8 shadow-[0_24px_64px_-24px_rgba(0,0,0,0.6)] backdrop-blur-sm">{children}</div>;
}

function PanelHeader({ children }) {
	return <div className="flex flex-col items-center text-center">{children}</div>;
}

function HeroIcon({ children }) {
	return <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-quaternary/70 bg-quaternary/30">{children}</div>;
}

function Eyebrow({ children }) {
	return <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-tertiary/90">{children}</span>;
}

function Title({ children }) {
	return <h1 className="mt-3 font-bricolage text-[22px] font-semibold tracking-tight text-primary sm:text-[24px]">{children}</h1>;
}

function Subtitle({ children }) {
	return <p className="mt-1.5 text-[13px] text-secondary">{children}</p>;
}

function MetaList({ children }) {
	return <dl className="mt-7 divide-y divide-quaternary/40 rounded-xl border border-quaternary/50 bg-quaternary/[0.04]">{children}</dl>;
}

function MetaItem({ label, value }) {
	return (
		<div className="flex items-center justify-between px-4 py-3 text-[12.5px]">
			<dt className="text-secondary">{label}</dt>
			<dd className="font-medium text-primary">{value}</dd>
		</div>
	);
}

function Alert({ tone = 'danger', title, description }) {
	const palette = {
		danger: { ring: 'border-red-500/25', icon: 'bg-red-500/10 text-red-400', Icon: TriangleAlert },
		success: { ring: 'border-tertiary/25', icon: 'bg-tertiary/10 text-tertiary', Icon: ShieldCheck },
		info: { ring: 'border-quaternary/60', icon: 'bg-quaternary/30 text-secondary', Icon: FileText },
	};
	const cfg = palette[tone] ?? palette.danger;
	const { Icon } = cfg;

	return (
		<div className={`flex items-start gap-3 rounded-xl border ${cfg.ring} bg-quaternary/[0.06] px-4 py-3`}>
			<div className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${cfg.icon}`}>
				<Icon size={13} />
			</div>
			<div className="min-w-0">
				<p className="text-[12.5px] font-semibold text-primary">{title}</p>
				{description && <p className="mt-0.5 text-[12px] leading-relaxed text-secondary">{description}</p>}
			</div>
		</div>
	);
}

function Footnote({ children }) {
	return <p className="mt-7 flex items-center justify-center gap-1.5 text-center text-[11px] text-secondary/80">{children}</p>;
}

function MissingKeyScreen() {
	return (
		<ScreenShell>
			<Panel>
				<PanelHeader>
					<HeroIcon>
						<KeyRound size={22} className="text-tertiary" strokeWidth={2.25} />
					</HeroIcon>
					<Eyebrow>Decryption key required</Eyebrow>
					<Title>This share is locked</Title>
					<Subtitle>
						The link you opened is missing the key fragment that decrypts your files. Ask the sender for the full URL — it should look like <code className="rounded-md border border-quaternary/60 bg-quaternary/30 px-1.5 py-0.5 font-mono text-[11.5px] text-primary">/s/&lt;id&gt;#&lt;key&gt;</code>.
					</Subtitle>
				</PanelHeader>
			</Panel>
		</ScreenShell>
	);
}

function ShareErrorScreen({ error }) {
	const message = error?.message ?? 'This share is unavailable.';
	const isNotFound = error?.status === 404 || /not found/i.test(message);
	const isGone = error?.status === 410 || /expired/i.test(message) || /revoked/i.test(message);

	const eyebrow = isNotFound ? 'Not found' : isGone ? 'Expired' : 'Unavailable';
	const title = isNotFound ? 'No such share' : isGone ? 'This share is no longer available' : 'Something went wrong';

	return (
		<ScreenShell>
			<Panel>
				<PanelHeader>
					<HeroIcon>
						<TriangleAlert size={22} className="text-red-400" strokeWidth={2.25} />
					</HeroIcon>
					<Eyebrow>{eyebrow}</Eyebrow>
					<Title>{title}</Title>
					<Subtitle>{message}</Subtitle>
				</PanelHeader>

				<Footnote>If you believe this is a mistake, contact the sender.</Footnote>
			</Panel>
		</ScreenShell>
	);
}
