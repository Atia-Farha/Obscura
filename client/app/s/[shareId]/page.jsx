'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { Download, FileText, KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react';

import Logo from '../../../components/ui/Logo';
import { decodeCEK } from '../../../lib/crypto/keys';
import { fetchShare, consumeShareDownload, fetchShareDownloadUrl } from '../../../lib/download';
import { useDownloadShare } from '../../../lib/download/useDownloadShare';
import { formatBytes } from '../../../lib/format';
import { formatRelativeTime } from '../../../lib/time';

const emptySubscribe = () => () => { };
const useIsClient = () => useSyncExternalStore(emptySubscribe, () => true, () => false);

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

	// পেজ ওপেন হলে শুধু ইনফো আনবে (কোনো কাউন্ট কাটবে না)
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

	// ডাউনলোড বাটনে ক্লিক করলেই কেবল কাউন্ট ১ কাটবে
	const handleStartDownload = async () => {
		if (!cekBase64) {
			toast.error('Missing decryption key in URL.');
			return;
		}

		try {
			let currentUrl = downloadUrl;

			// যদি এখনো লিংক না নেওয়া হয়ে থাকে, তবে সার্ভার থেকে ১টি কাউন্ট ব্যবহার করে লিংক আনা হবে
			if (!currentUrl) {
				const accessData = await consumeShareDownload(shareId);
				currentUrl = accessData.downloadUrl;
				setDownloadUrl(currentUrl);
				setGrantToken(accessData.grantToken ?? null);

				// স্ক্রিনের "Uses remaining" কাউন্ট আপডেট করা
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
					<Logo size="lg" className="mx-auto mb-6 justify-center" />
					<h1 className="text-center text-xl font-semibold tracking-tight text-primary">Looking up share…</h1>
					<p className="mt-2 text-center text-[13px] text-secondary">Connecting to Obscura.</p>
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
				<Logo size="lg" className="mx-auto mb-5 justify-center" />

				<div className="mb-4 flex items-center justify-center gap-2">
					{cekBase64 ? <ShieldCheck size={18} className="text-tertiary" /> : <ShieldAlert size={18} className="text-red-400" />}
					<span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary">{cekBase64 ? 'Zero-knowledge ready' : 'Key required'}</span>
				</div>

				<h1 className="text-center font-bricolage text-[26px] font-bold tracking-tight text-primary sm:text-[30px]">You&apos;ve received encrypted files</h1>

				<p className="mt-2 text-center text-[13px] text-secondary sm:text-[14px]">{fileCount > 1 ? `${fileCount} files · ${formatBytes(objectSize)}` : fileCount === 1 ? `1 file · ${formatBytes(objectSize)}` : formatBytes(objectSize)}</p>

				<dl className="mt-6 grid grid-cols-2 gap-3 text-[12px]">
					<Meta label="Expires in">{expiresInLabel ?? meta.expiresAt ?? '—'}</Meta>

					<Meta label="Uses remaining">{meta.remainingUses ?? 'unlimited'}</Meta>
				</dl>

				{downloadStatus === 'idle' || downloadStatus === 'fetching' ? (
					<button type="button" onClick={handleStartDownload} disabled={downloadStatus !== 'idle'} className="btn-primary mt-6 w-full">
						<Download size={14} />
						{downloadStatus === 'fetching' ? 'Preparing…' : 'Download & decrypt'}
					</button>
				) : null}

				{(downloadStatus === 'streaming' || downloadStatus === 'finalizing') && (
					<div className="mt-6 space-y-2">
						<div className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-secondary">
							<span>{downloadStatus === 'streaming' ? 'Decrypting' : 'Finalizing'}</span>
							<span>
								{formatBytes(bytesProcessed)} / {totalBytes > 0 ? formatBytes(totalBytes) : '—'}
							</span>
						</div>

						<div className="h-1.5 w-full overflow-hidden rounded-full bg-quaternary/40">
							<div className="h-full rounded-full bg-tertiary transition-[width] duration-500 ease-out" style={{ width: totalBytes > 0 ? `${Math.min(100, (bytesProcessed / totalBytes) * 100).toFixed(1)}%` : '0%' }} />
						</div>

						<button type="button" onClick={abort} className="btn-secondary mt-3 w-full">
							Cancel
						</button>
					</div>
				)}

				{downloadStatus === 'ready' && (
					<div className="mt-6 space-y-3">
						<div className="flex items-center justify-center gap-2 rounded-lg border border-tertiary/30 bg-tertiary/10 px-4 py-3 text-[12px] text-tertiary">
							<FileText size={14} />
							Decryption complete.
						</div>

						<button type="button" onClick={handleSave} className="btn-primary w-full">
							<Download size={14} />
							Save to device
						</button>
					</div>
				)}

				{downloadStatus === 'error' && (
					<div className="mt-6 space-y-3">
						<div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-[12px] leading-relaxed text-red-400">{downloadError?.message ?? 'Decryption failed.'}</div>

						<button type="button" onClick={handleStartDownload} className="btn-secondary w-full">
							Try again
						</button>

						<button type="button" onClick={handleRefreshUrl} disabled={!grantToken} className="btn-secondary w-full">
							Refresh download link
						</button>
					</div>
				)}

				<p className="mt-6 text-center text-[10px] uppercase tracking-[0.18em] text-secondary/70">Decryption happens in your browser. So the server never sees your files.</p>
			</Panel>
		</ScreenShell>
	);
}

function ScreenShell({ children }) {
	return <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">{children}</div>;
}

function Panel({ children }) {
	return <div className="w-full max-w-md rounded-2xl border border-quaternary/70 bg-gradient-to-br from-quaternary/30 via-quaternary/15 to-quaternary/20 p-8 backdrop-blur-sm">{children}</div>;
}

function Meta({ label, children }) {
	return (
		<div className="rounded-lg border border-quaternary/60 bg-quaternary/15 px-3 py-2.5">
			<dt className="text-[10px] font-semibold uppercase tracking-[0.18em] text-secondary">{label}</dt>
			<dd className="mt-1 text-[13px] font-medium text-primary">{children}</dd>
		</div>
	);
}

function MissingKeyScreen() {
	return (
		<ScreenShell>
			<Panel>
				<Logo size="lg" className="mx-auto mb-6 justify-center" />

				<div className="mb-4 flex items-center justify-center gap-2">
					<KeyRound size={18} className="text-tertiary" />
					<span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary">Decryption key required</span>
				</div>

				<h1 className="text-center font-bricolage text-[24px] font-bold tracking-tight text-primary">This share is locked</h1>

				<p className="mt-3 text-center text-[13px] leading-relaxed text-secondary">
					The link you opened is missing the key fragment that decrypts your files. Ask the sender for the full URL. It should look like <code className="rounded bg-quaternary/30 px-1.5 py-0.5 font-mono text-[12px] text-primary">/s/&lt;id&gt;#&lt;key&gt;</code>.
				</p>
			</Panel>
		</ScreenShell>
	);
}

function ShareErrorScreen({ error }) {
	const message = error?.message ?? 'This share is unavailable.';
	const isNotFound = error?.status === 404 || /not found/i.test(message);
	const isGone = error?.status === 410 || /expired/i.test(message) || /revoked/i.test(message);

	return (
		<ScreenShell>
			<Panel>
				<Logo size="lg" className="mx-auto mb-6 justify-center" />

				<div className="mb-4 flex items-center justify-center gap-2">
					<ShieldAlert size={18} className="text-red-400" />
					<span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary">{isNotFound ? 'Not found' : isGone ? 'Expired' : 'Unavailable'}</span>
				</div>

				<h1 className="text-center font-bricolage text-[26px] font-bold tracking-tight text-primary sm:text-[30px]">{isNotFound ? 'No such share' : isGone ? 'This share is no longer available' : 'Something went wrong'}</h1>

				<p className="mt-3 text-center text-[13px] leading-relaxed text-secondary">{message}</p>

				<p className="mt-6 text-center text-[10px] uppercase tracking-[0.18em] text-secondary/70">If you believe this is a mistake, contact the sender.</p>
			</Panel>
		</ScreenShell>
	);
}