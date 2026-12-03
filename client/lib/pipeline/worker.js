import { runPipelineMain } from './main.js';

const PROGRESS_INTERVAL_MS = 100;
const MAX_IN_FLIGHT_PARTS = 2;

let aborted = false;
let inFlight = 0;
let ackResolver = null;

function releaseAckWaiter() {
	if (ackResolver) {
		const resolve = ackResolver;
		ackResolver = null;
		resolve();
	}
}

function waitForPartSlot() {
	if (aborted || inFlight < MAX_IN_FLIGHT_PARTS) {
		return Promise.resolve();
	}
	return new Promise((resolve) => {
		ackResolver = resolve;
	});
}

self.onmessage = async (event) => {
	const { type, payload } = event.data ?? {};

	if (type === 'abort') {
		aborted = true;
		releaseAckWaiter();
		return;
	}

	if (type === 'partAck') {
		if (inFlight > 0) inFlight--;
		releaseAckWaiter();
		return;
	}

	if (type === 'start') {
		aborted = false;
		inFlight = 0;
		ackResolver = null;

		let lastProgressAt = 0;

		try {
			const { partCount, objectSize } = await runPipelineMain({
				files: payload.files,
				cekBytes: payload.cekBytes,
				wrap: payload.wrap ?? true,
				isAborted: () => aborted,
				onProgress(bytesProcessed, totalBytes) {
					const now = performance.now();
					if (now - lastProgressAt >= PROGRESS_INTERVAL_MS || bytesProcessed === totalBytes) {
						lastProgressAt = now;
						postMessage({ type: 'progress', payload: { bytesProcessed, totalBytes } });
					}
				},
				async onPart(partNumber, partBytes, isFinal) {
					await waitForPartSlot();
					if (aborted) throw new Error('Aborted');

					inFlight++;
					postMessage(
						{
							type: 'part',
							payload: {
								partNumber,
								buffer: partBytes.buffer,
								isFinal,
							},
						},
						[partBytes.buffer],
					);
				},
			});

			if (aborted) return;
			postMessage({ type: 'done', payload: { partCount, objectSize } });
		} catch (err) {
			if (aborted) return;
			postMessage({ type: 'error', payload: { message: err?.message ?? String(err) } });
		}
	}
};
