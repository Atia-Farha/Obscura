import { runPipelineMain } from './main.js';

export function createPipeline({ onProgress, onPart, onDone, onError, wrap = true }) {
	let isAborted = false;

	return {
		start(files, cekBytes) {
			isAborted = false;

			(async () => {
				try {
					const { partCount, objectSize } = await runPipelineMain({
						files,
						cekBytes,
						onProgress,
						onPart,
						isAborted: () => isAborted,
						wrap,
					});
					if (isAborted) return;
					onDone?.({ partCount, objectSize });
				} catch (err) {
					if (isAborted) return;
					onError?.(err?.message ?? String(err));
				}
			})();
		},

		abort() {
			isAborted = true;
		},

		destroy() {
			isAborted = true;
		},
	};
}
