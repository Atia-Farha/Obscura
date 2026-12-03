'use client';

import { useCallback, useRef } from 'react';
import { useSWRConfig } from 'swr';

import { putBlob } from '../../lib/api.js';
import { OBJECT_HEADER_SIZE, PLAINTEXT_CHUNK_SIZE, CRYPTO_ABYTES } from '../../lib/crypto/format.js';

function estimateEncryptedSize(files, totalBytes, maxShareSize) {
	const nameBytes = files.reduce((sum, entry) => sum + 128 + new TextEncoder().encode(entry.file?.name ?? '').byteLength * 2, 128);
	const plaintextWithZip = totalBytes + nameBytes;
	const chunkCount = Math.max(1, Math.ceil(plaintextWithZip / PLAINTEXT_CHUNK_SIZE));
	const estimated = OBJECT_HEADER_SIZE + plaintextWithZip + chunkCount * CRYPTO_ABYTES;
	return maxShareSize && totalBytes <= maxShareSize ? Math.min(estimated, maxShareSize) : estimated;
}

export function useEncryptShare({ getValues, useMode, files, maxShareSize, onStatus }) {
	const pipelineRef = useRef(null);
	const shareIdRef = useRef(null);
	const abortedRef = useRef(false);
	const abortControllerRef = useRef(null);
	const progressRafRef = useRef(null);
	const pendingProgressRef = useRef(null);

	const { mutate: globalMutate } = useSWRConfig();

	const emit = (phase, extra) => {
		if (abortedRef.current) return;
		onStatus?.({ phase, ...extra });
	};

	const flushProgress = () => {
		progressRafRef.current = null;
		if (pendingProgressRef.current) {
			emit('progress', pendingProgressRef.current);
			pendingProgressRef.current = null;
		}
	};

	const scheduleProgressFlush = (next) => {
		pendingProgressRef.current = next;
		if (progressRafRef.current == null) {
			progressRafRef.current = requestAnimationFrame(flushProgress);
		}
	};

	const encryptShare = async ({ totalBytes }) => {
		abortedRef.current = false;
		shareIdRef.current = null;
		emit('preparing');

		const [{ generateCEK, encodeCEK }, { createPipeline }, { initiateShare, completeShare }, { APP_BASE_URL }] = await Promise.all([import('../../lib/crypto/keys.js'), import('../../lib/pipeline/client.js'), import('../../lib/shares.js'), import('../../lib/env.js')]);

		if (abortedRef.current) return;

		let cekBytes;
		try {
			cekBytes = await generateCEK();
		} catch {
			emit('error', { message: 'Failed to initialise encryption. Please reload and try again.' });
			return;
		}

		let shareId, partUrls;
		try {
			const { hours, minutes, uses } = getValues();
			const expiryHours = (Number(hours) * 60 + Number(minutes)) / 60;
			const expectedSize = estimateEncryptedSize(files, totalBytes, maxShareSize);
			const result = await initiateShare({
				fileCount: files.length,
				expectedSize,
				expiryHours,
				maxUses: useMode === 'limited' ? Number(uses) : null,
			});
			shareId = result.shareId;
			partUrls = result.partUrls;
			shareIdRef.current = shareId;
		} catch (err) {
			if (abortedRef.current) return;
			emit('error', { message: `${err.message}` });
			return;
		}

		if (abortedRef.current) return;

		abortControllerRef.current = new AbortController();
		const totalExpectedParts = partUrls.length;
		const etags = [];
		let startedUpload = false;

		emit('encrypting', { bytesProcessed: 0, totalBytes, totalParts: totalExpectedParts });

		const pipeline = createPipeline({
			wrap: true,

			onProgress(bytesProcessed, total) {
				if (!startedUpload) {
					scheduleProgressFlush({ bytesProcessed, totalBytes: total });
				}
			},

			async onPart(partNumber, blob) {
				if (abortedRef.current) return;

				if (!startedUpload) {
					startedUpload = true;
					emit('uploading', { uploadedParts: 0, totalParts: totalExpectedParts });
				}

				const url = partUrls[partNumber - 1]?.url ?? partUrls[partNumber - 1];
				if (!url) {
					throw new Error(`Missing presigned URL for part ${partNumber}.`);
				}

				let etag = null;
				for (let attempt = 0; attempt < 3; attempt++) {
					try {
						const response = await putBlob(url, blob, { signal: abortControllerRef.current?.signal });
						const rawEtag = response.headers?.['etag'] ?? response.headers?.['ETag'] ?? null;
						etag = typeof rawEtag === 'string' && rawEtag.length > 0 ? rawEtag : null;
						if (!etag) {
							throw new Error(`Upload returned no ETag for part ${partNumber}.`);
						}
						break;
					} catch (err) {
						if (err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') {
							throw err;
						}
						if (attempt === 2) {
							throw new Error(`Upload failed on part ${partNumber}: ${err.message}`);
						}
						await new Promise((r) => setTimeout(r, 1000 * 3 ** attempt));
					}
				}

				etags.push({ PartNumber: partNumber, ETag: etag });
				emit('progress', { uploadedParts: etags.length, totalParts: totalExpectedParts });
			},

			async onDone({ objectSize }) {
				if (abortedRef.current) return;

				emit('finalizing');

				try {
					await completeShare(shareId, { parts: etags, objectSize });
				} catch (err) {
					if (abortedRef.current) return;
					emit('error', { message: `Could not finalise upload: ${err.message}` });
					return;
				}

				const link = `${APP_BASE_URL}/s/${shareId}#${await encodeCEK(cekBytes)}`;
				globalMutate('/api/v1/shares');
				emit('ready', { shareUrl: link, objectSize });
			},

			onError(message) {
				if (abortedRef.current) return;
				emit('error', { message });
				pipelineRef.current = null;
			},
		});

		pipelineRef.current = pipeline;
		const rawFiles = files.map((entry) => entry.file);
		pipeline.start(rawFiles, cekBytes);
	};

	const abortShare = async () => {
		abortedRef.current = true;
		pipelineRef.current?.abort();
		abortControllerRef.current?.abort();

		if (shareIdRef.current) {
			const { revokeShare } = await import('../../lib/shares.js');
			revokeShare(shareIdRef.current).catch(() => {});
		}

		emit('aborted');
	};

	const cleanup = useCallback(() => {
		pipelineRef.current?.destroy();
		pipelineRef.current = null;
		abortControllerRef.current?.abort();
		abortControllerRef.current = null;
		shareIdRef.current = null;
		abortedRef.current = false;
		if (progressRafRef.current != null) {
			cancelAnimationFrame(progressRafRef.current);
			progressRafRef.current = null;
		}
		pendingProgressRef.current = null;
	}, []);

	return { encryptShare, abortShare, cleanup };
}
