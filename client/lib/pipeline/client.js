// Pipeline worker client
export function createPipeline({ onProgress, onPart, onDone, onError }) {
	const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });

	worker.onmessage = (event) => {
		const { type, payload } = event.data ?? {};

		if (type === 'progress') {
			onProgress?.(payload.bytesProcessed, payload.totalBytes);
		} else if (type === 'part') {
			onPart?.(payload.partNumber, payload.blob, payload.isFinal ?? false);
		} else if (type === 'done') {
			onDone?.(payload);
		} else if (type === 'error') {
			onError?.(payload.message);
		} else {
			console.warn('[Pipeline] Unknown message:', type);
		}
	};

	worker.onerror = (err) => {
		onError?.(err.message ?? 'Worker error');
	};

	return {
		start(files, cekBytes) {
			worker.postMessage({ type: 'start', payload: { files, cekBytes } });
		},
		abort() {
			worker.postMessage({ type: 'abort' });
		},
		destroy() {
			worker.terminate();
		},
	};
}
