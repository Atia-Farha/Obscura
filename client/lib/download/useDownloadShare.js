'use client';

import { useEffect, useRef, useState } from 'react';

export function useDownloadShare() {
	const workerRef = useRef(null);
	const [status, setStatus] = useState('idle');
	const [bytesProcessed, setBytesProcessed] = useState(0);
	const [totalBytes, setTotalBytes] = useState(0);
	const [result, setResult] = useState(null);
	const [error, setError] = useState(null);

	useEffect(() => {
		return () => {
			workerRef.current?.terminate();
			workerRef.current = null;
		};
	}, []);

	const download = async ({ url, cekBytes }) => {
		setStatus('fetching');
		setError(null);
		setBytesProcessed(0);
		setTotalBytes(0);
		setResult(null);

		const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
		workerRef.current = worker;

		worker.onmessage = (event) => {
			const { type, payload } = event.data ?? {};

			if (type === 'progress') {
				setBytesProcessed(payload.bytesProcessed ?? 0);
				setTotalBytes(payload.totalBytes ?? 0);
			} else if (type === 'status') {
				setStatus(payload.phase);
			} else if (type === 'done') {
				setStatus('ready');
				setResult({ blob: payload.blob });
				worker.terminate();
				workerRef.current = null;
			} else if (type === 'error') {
				setStatus('error');
				setError(new Error(payload.message ?? 'Download failed'));
				worker.terminate();
				workerRef.current = null;
			}
		};

		worker.onerror = (err) => {
			setStatus('error');
			setError(new Error(err.message ?? 'Download worker error'));
			worker.terminate();
			workerRef.current = null;
		};

		worker.postMessage({
			type: 'start',
			payload: { url, cekBytes },
		});
	};

	const abort = () => {
		workerRef.current?.postMessage({ type: 'abort' });
		workerRef.current?.terminate();
		workerRef.current = null;
		setStatus('idle');
	};

	const reset = () => {
		setStatus('idle');
		setError(null);
		setResult(null);
		setBytesProcessed(0);
		setTotalBytes(0);
	};

	return { status, bytesProcessed, totalBytes, result, error, download, abort, reset };
}
