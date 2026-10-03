import { Unzip, UnzipPassThrough } from 'fflate';
import { getSodium } from '../crypto/sodium.js';
import { MAGIC, FORMAT_VERSION, CHUNK_SIZE_LOG2, PLAINTEXT_CHUNK_SIZE, CRYPTO_ABYTES, SECRETSTREAM_HEADER_BYTES, OBJECT_HEADER_SIZE } from '../crypto/format.js';

let aborted = false;

self.onmessage = async (event) => {
	const { type, payload } = event.data ?? {};

	if (type === 'abort') {
		aborted = true;
	} else if (type === 'start') {
		aborted = false;

		try {
			await runDownload(payload.url, payload.cekBytes);
		} catch (err) {
			if (!aborted) self.postMessage({ type: 'error', payload: { message: err?.message ?? String(err) } });
		}
	}
};

const throwIfAborted = () => {
	if (aborted) throw new Error('Aborted');
};

async function runDownload(url, cekBytes) {
	if (!(cekBytes instanceof Uint8Array) || cekBytes.length !== 32) {
		throw new Error('Invalid CEK: expected Uint8Array(32).');
	}

	const res = await fetch(url);
	if (!res.ok) throw new Error(`Failed to fetch encrypted blob: HTTP ${res.status}`);
	if (!res.body) throw new Error('Empty response body.');

	const reader = res.body.getReader();

	const headerBuf = new Uint8Array(OBJECT_HEADER_SIZE);
	let headerFilled = 0;
	while (headerFilled < headerBuf.byteLength) {
		throwIfAborted();
		const { value, done } = await reader.read();
		if (done) throw new Error('Encrypted blob truncated: missing object header.');
		const take = Math.min(value.byteLength, headerBuf.byteLength - headerFilled);
		headerBuf.set(value.subarray(0, take), headerFilled);
		headerFilled += take;

		if (take < value.byteLength) {
			startDecrypt(headerBuf, cekBytes, reader, value.subarray(take));
			return;
		}
	}

	startDecrypt(headerBuf, cekBytes, reader, new Uint8Array(0));
}

function startDecrypt(headerBuf, cekBytes, reader, carry) {
	for (let i = 0; i < MAGIC.byteLength; i++) {
		if (headerBuf[i] !== MAGIC[i]) {
			throw new Error('Invalid object: bad magic bytes.');
		}
	}
	if (headerBuf[4] !== FORMAT_VERSION) {
		throw new Error(`Unsupported object format version: ${headerBuf[4]}`);
	}
	if (headerBuf[6] !== CHUNK_SIZE_LOG2) {
		throw new Error(`Unsupported chunk size log2: ${headerBuf[6]}`);
	}

	const ssHeader = headerBuf.subarray(8, 8 + SECRETSTREAM_HEADER_BYTES);

	getSodium().then((sodium) => {
		const { state: ssState } = sodium.crypto_secretstream_xchacha20poly1305_init_pull(ssHeader, cekBytes);

		const cipherChunkSize = PLAINTEXT_CHUNK_SIZE + CRYPTO_ABYTES;

		let buffer = carry.byteLength > 0 ? new Uint8Array(carry) : new Uint8Array(0);

		const unzip = new Unzip((fnErr, data) => {
			if (fnErr) {
				self.postMessage({ type: 'error', payload: { message: `Unzip failed: ${fnErr.message}` } });
				return;
			}

			const blobs = [];
			for (const [name, stream] of data) {
				if (stream instanceof UnzipPassThrough) {
					stream.ondata = (err, chunk) => {
						if (err) {
							self.postMessage({ type: 'error', payload: { message: `Stream failed for ${name}: ${err.message}` } });
							return;
						}
						blobs.push(new Blob([chunk], { type: 'application/octet-stream' }));
					};
					stream.start();
				} else {
					blobs.push(new Blob([stream], { type: 'application/octet-stream' }));
				}
			}

			const blob = new Blob(blobs, { type: 'application/zip' });
			self.postMessage({ type: 'done', payload: { blob } });
		});

		const feedPlain = (plain) => {
			unzip.push(plain, false);
		};

		const finalize = () => {
			unzip.push(new Uint8Array(0), true);
		};

		const pump = async () => {
			try {
				while (true) {
					if (aborted) return;

					if (buffer.byteLength < cipherChunkSize) {
						const { value, done } = await reader.read();
						if (done) {
							if (buffer.byteLength > 0) {
								throw new Error(`Truncated cipher stream: ${buffer.byteLength} bytes remaining.`);
							}
							finalize();
							return;
						}

						const next = new Uint8Array(buffer.byteLength + value.byteLength);
						next.set(buffer, 0);
						next.set(value, buffer.byteLength);
						buffer = next;
					}

					const cipher = buffer.subarray(0, cipherChunkSize);
					const result = sodium.crypto_secretstream_xchacha20poly1305_pull(ssState, cipher, null);

					feedPlain(result.message);

					buffer = buffer.subarray(cipherChunkSize);
				}
			} catch (err) {
				if (!aborted) self.postMessage({ type: 'error', payload: { message: err?.message ?? String(err) } });
			}
		};

		pump();
	});
}
