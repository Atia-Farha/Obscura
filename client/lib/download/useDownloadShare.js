'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export function useDownloadShare() {
	const workerRef = useRef(null);
	const [status, setStatus] = useState('idle');
	const [bytesProcessed, setBytesProcessed] = useState(0);
	const [totalBytes, setTotalBytes] = useState(0);
	const [result, setResult] = useState(null);
	const [error, setError] = useState(null);

	const terminateWorker = useCallback(() => {
		if (workerRef.current) {
			workerRef.current.terminate();
			workerRef.current = null;
		}
	}, []);

	const abort = useCallback(() => {
		const w = workerRef.current;
		if (w) {
			try {
				w.postMessage({ type: 'abort' });
			} catch {}
			w.terminate();
			workerRef.current = null;
		}
		setStatus('idle');
	}, []);

	const download = useCallback(
		({ url, cekBytes, fileName, fileCount }) => {
			if (workerRef.current) {
				workerRef.current.terminate();
				workerRef.current = null;
			}

			setStatus('fetching');
			setError(null);
			setBytesProcessed(0);
			setTotalBytes(0);
			setResult(null);

			const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
			workerRef.current = worker;

			const cekBuffer = new Uint8Array(cekBytes.byteLength);
			cekBuffer.set(cekBytes);
			const cekTransfer = cekBuffer.buffer;

			worker.onmessage = (event) => {
				const { type, payload } = event.data ?? {};

				switch (type) {
					case 'progress': {
						setBytesProcessed(payload.bytesProcessed ?? 0);
						setTotalBytes(payload.totalBytes ?? 0);
						if (payload.phase === 'decrypting' || payload.phase === 'unzipping') {
							setStatus((prev) => (prev === 'fetching' ? 'streaming' : prev));
						}
						break;
					}
					case 'file': {
						setResult((prev) => {
							const files = prev?.files ? [...prev.files] : [];
							const existingIdx = files.findIndex((f) => f.name === payload.name);
							const row = { name: payload.name, size: payload.size, bytes: null };
							if (existingIdx >= 0) {
								files[existingIdx] = { ...files[existingIdx], size: payload.size };
							} else {
								files.push(row);
							}
							return { files };
						});
						break;
					}
					case 'fileBytes': {
						setResult((prev) => {
							if (!prev?.files) return prev;
							const files = prev.files.map((f) => (f.name === payload.name ? { ...f, bytes: payload.bytes, size: payload.bytes?.byteLength ?? f.size } : f));
							return { ...prev, files };
						});
						break;
					}
					case 'done': {
						setStatus('ready');
						terminateWorker();
						break;
					}
					case 'error': {
						setError(new Error(payload?.message ?? 'Decryption failed.'));
						setStatus('error');
						terminateWorker();
						break;
					}
					default:
						break;
				}
			};

			worker.onerror = (event) => {
				setError(new Error(event?.message || 'Worker error.'));
				setStatus('error');
				terminateWorker();
			};

			worker.postMessage({ type: 'start', payload: { url, cekBytes: cekBuffer, fileName, fileCount } }, [cekTransfer]);
		},
		[terminateWorker],
	);

	const reset = useCallback(() => {
		terminateWorker();
		setStatus('idle');
		setError(null);
		setResult(null);
		setBytesProcessed(0);
		setTotalBytes(0);
	}, [terminateWorker]);

	useEffect(() => {
		return () => {
			if (workerRef.current) {
				workerRef.current.terminate();
				workerRef.current = null;
			}
		};
	}, []);

	return { status, bytesProcessed, totalBytes, result, error, download, abort, reset };
}
