'use client';

import { useCallback, useRef } from 'react';
import { useSWRConfig } from 'swr';

import { putBlob } from '../../lib/api.js';

export function useEncryptShare({ getValues, useMode, files, onStatus }) {
	const partsRef = useRef([]);
	const objectSizeRef = useRef(0);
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

		partsRef.current = [];
		objectSizeRef.current = 0;

		emit('encrypting', { bytesProcessed: 0, totalBytes, totalParts: 0 });

		const pipeline = createPipeline({
			wrap: true,

			onProgress(bytesProcessed, total) {
				scheduleProgressFlush({ bytesProcessed, totalBytes: total });
			},

			onPart(partNumber, blob, isFinal) {
				partsRef.current.push({ partNumber, blob, isFinal });
			},

			async onDone({ partCount, objectSize }) {
				if (abortedRef.current) return;

				objectSizeRef.current = objectSize;
				emit('progress', { bytesProcessed: objectSize, totalBytes: objectSize });

				emit('uploading', { uploadedParts: 0, totalParts: partCount });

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
					emit('error', { message: `${err.message}` });
					pipelineRef.current?.destroy();
					pipelineRef.current = null;
					return;
				}

				abortControllerRef.current = new AbortController();
				const collectedParts = partsRef.current;
				const etags = [];

				for (let i = 0; i < collectedParts.length; i++) {
					if (abortedRef.current) return;

					const { partNumber, blob } = collectedParts[i];
					const url = partUrls[i]?.url ?? partUrls[i];

					if (!url) {
						emit('error', { message: `Missing presigned URL for part ${partNumber}.` });
						return;
					}

					let etag = null;
					let partFailed = false;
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
							if (err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') return;
							if (attempt === 2) {
								if (!abortedRef.current) {
									emit('error', { message: `Upload failed on part ${partNumber}: ${err.message}` });
								}
								partFailed = true;
								break;
							}
							await new Promise((r) => setTimeout(r, 1000 * 3 ** attempt));
						}
					}

					if (partFailed) return;

					etags.push({ PartNumber: partNumber, ETag: etag });
					emit('progress', { uploadedParts: i + 1, totalParts: partCount });
				}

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
				emit('error', { message: `Encryption failed: ${message}` });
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
		partsRef.current = [];
		objectSizeRef.current = 0;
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
