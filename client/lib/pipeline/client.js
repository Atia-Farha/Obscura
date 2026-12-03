export function createPipeline({ onProgress, onPart, onDone, onError, wrap = true }) {
	let worker = null;
	let isAborted = false;
	let partQueue = Promise.resolve();
	let failed = false;

	const terminateWorker = () => {
		if (worker) {
			worker.terminate();
			worker = null;
		}
	};

	return {
		start(files, cekBytes) {
			terminateWorker();
			isAborted = false;
			failed = false;
			partQueue = Promise.resolve();

			worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });

			const cekBuffer = new Uint8Array(cekBytes.byteLength);
			cekBuffer.set(cekBytes);
			const cekTransfer = cekBuffer.buffer;

			worker.onmessage = (event) => {
				const { type, payload } = event.data ?? {};
				if (isAborted || failed) return;

				switch (type) {
					case 'progress': {
						onProgress?.(payload.bytesProcessed, payload.totalBytes);
						break;
					}
					case 'part': {
						const { partNumber, buffer, isFinal } = payload;
						const blob = new Blob([buffer]);
						partQueue = partQueue.then(async () => {
							if (isAborted || failed) return;
							try {
								await onPart?.(partNumber, blob, isFinal);
								worker?.postMessage({ type: 'partAck', payload: { partNumber } });
							} catch (err) {
								if (isAborted || failed) return;
								failed = true;
								terminateWorker();
								onError?.(err?.message ?? String(err));
							}
						});
						break;
					}
					case 'done': {
						const summary = payload;
						partQueue = partQueue.then(async () => {
							if (isAborted || failed) return;
							terminateWorker();
							await onDone?.(summary);
						});
						break;
					}
					case 'error': {
						failed = true;
						terminateWorker();
						onError?.(payload?.message ?? 'Encryption failed.');
						break;
					}
					default:
						break;
				}
			};

			worker.onerror = (event) => {
				if (isAborted || failed) return;
				failed = true;
				terminateWorker();
				onError?.(event?.message || 'Encryption worker error.');
			};

			worker.postMessage({ type: 'start', payload: { files, cekBytes: cekBuffer, wrap } }, [cekTransfer]);
		},

		abort() {
			isAborted = true;
			if (worker) {
				try {
					worker.postMessage({ type: 'abort' });
				} catch {}
				terminateWorker();
			}
		},

		destroy() {
			this.abort();
		},
	};
}
