import { Unzip, UnzipInflate, UnzipPassThrough } from 'fflate';
import { getSodium } from '../crypto/sodium.js';
import { MAGIC, FORMAT_VERSION, FLAGS, CHUNK_SIZE_LOG2, PLAINTEXT_CHUNK_SIZE, CRYPTO_ABYTES, SECRETSTREAM_HEADER_BYTES, OBJECT_HEADER_SIZE } from '../crypto/format.js';

const PROGRESS_INTERVAL_MS = 100;

let aborted = false;

self.onmessage = async (event) => {
	const { type, payload } = event.data ?? {};

	if (type === 'abort') {
		aborted = true;
		return;
	}

	if (type === 'start') {
		aborted = false;

		try {
			await runDownload({
				url: payload.url,
				cekBytes: payload.cekBytes,
				fileName: payload.fileName,
			});
		} catch (err) {
			if (aborted) return;
			postMessage({ type: 'error', payload: { message: err?.message ?? String(err) } });
		}
	}
};

function throwIfAborted() {
	if (aborted) throw new Error('Aborted');
}

function emitProgress(bytesProcessed, totalBytes, phase) {
	postMessage({ type: 'progress', payload: { bytesProcessed, totalBytes, phase } });
}

function toTransferable(chunk) {
	if (chunk.byteOffset === 0 && chunk.byteLength === chunk.buffer.byteLength) {
		return chunk;
	}
	return new Uint8Array(chunk);
}

async function runDownload({ url, cekBytes, fileName: fallbackName }) {
	if (!(cekBytes instanceof Uint8Array) || cekBytes.byteLength !== 32) {
		throw new Error('Invalid CEK: expected Uint8Array(32).');
	}

	emitProgress(0, 0, 'fetching');

	const res = await fetch(url);
	throwIfAborted();
	if (!res.ok) throw new Error(`Failed to fetch file: HTTP ${res.status}`);
	if (!res.body) throw new Error('Empty response body.');

	const contentLength = Number(res.headers.get('content-length') || 0) || 0;
	emitProgress(0, contentLength, 'fetching');

	const reader = res.body.getReader();
	let bytesReceived = 0;
	let lastEmittedAt = 0;

	const maybeEmitFetchProgress = () => {
		const now = performance.now();
		if (now - lastEmittedAt >= PROGRESS_INTERVAL_MS) {
			lastEmittedAt = now;
			emitProgress(bytesReceived, contentLength, 'fetching');
		}
	};

	// --- Read & validate object header ---
	const headerBuf = new Uint8Array(OBJECT_HEADER_SIZE);
	let headerFilled = 0;
	let carry = new Uint8Array(0);

	while (headerFilled < headerBuf.byteLength) {
		throwIfAborted();
		const { value, done } = await reader.read();
		if (done) throw new Error('Encrypted blob truncated: missing object header.');

		bytesReceived += value.byteLength;
		maybeEmitFetchProgress();

		const take = Math.min(value.byteLength, headerBuf.byteLength - headerFilled);
		headerBuf.set(value.subarray(0, take), headerFilled);
		headerFilled += take;

		if (take < value.byteLength) {
			carry = value.subarray(take);
			break;
		}
	}

	for (let i = 0; i < MAGIC.byteLength; i++) {
		if (headerBuf[i] !== MAGIC[i]) throw new Error('Invalid object: bad magic bytes.');
	}
	if (headerBuf[4] !== FORMAT_VERSION && headerBuf[4] !== 0x01) {
		throw new Error(`Unsupported format version: ${headerBuf[4]}. This share was created with an incompatible version of Obscura and cannot be decrypted.`);
	}
	if (headerBuf[6] !== CHUNK_SIZE_LOG2) throw new Error(`Unsupported chunk size: ${headerBuf[6]}`);

	const headerVersion = headerBuf[4];
	const isWrapped = headerVersion === 0x01 ? true : (headerBuf[5] & FLAGS.WRAPPED) === FLAGS.WRAPPED;

	const ssHeader = headerBuf.subarray(8, 8 + SECRETSTREAM_HEADER_BYTES);
	const sodium = await getSodium();
	throwIfAborted();
	const pullRes = sodium.crypto_secretstream_xchacha20poly1305_init_pull(ssHeader, cekBytes);
	const ssState = typeof pullRes === 'object' && pullRes?.state ? pullRes.state : pullRes;

	const cipherChunkSize = PLAINTEXT_CHUNK_SIZE + CRYPTO_ABYTES;
	let buffer = carry.byteLength > 0 ? new Uint8Array(carry) : new Uint8Array(0);
	lastEmittedAt = performance.now();
	emitProgress(0, contentLength, isWrapped ? 'unzipping' : 'decrypting');

	let streamError = null;
	let unzip = null;
	let rawStarted = false;
	let rawName = fallbackName || 'file';
	let rawSize = 0;

	if (isWrapped) {
		unzip = new Unzip((file) => {
			if (aborted) return;
			const name = file.name || fallbackName || 'file';
			let fileSize = 0;
			postMessage({ type: 'file', payload: { name, size: file.size ?? 0 } });

			file.ondata = (err, chunk, final) => {
				if (aborted) return;
				if (err) {
					streamError = err;
					return;
				}
				if (chunk && chunk.byteLength > 0) {
					fileSize += chunk.byteLength;
					const out = toTransferable(chunk);
					postMessage({ type: 'fileChunk', payload: { name, chunk: out, size: fileSize } }, [out.buffer]);
				}
				if (final) {
					postMessage({ type: 'fileEnd', payload: { name, size: fileSize } });
				}
			};

			file.start();
		});
		unzip.register(UnzipInflate);
		unzip.register(UnzipPassThrough);
	}

	function handlePlaintextChunk(plainChunk) {
		if (!plainChunk || plainChunk.byteLength === 0) return;

		if (isWrapped) {
			unzip.push(plainChunk, false);
			if (streamError) {
				throw new Error(`Could not parse encrypted container: ${streamError?.message ?? String(streamError)}`);
			}
			return;
		}

		if (!rawStarted) {
			rawStarted = true;
			if (!rawName.includes('.')) {
				const ext = sniffExtension(plainChunk);
				if (ext) rawName = `${rawName}.${ext}`;
			}
			postMessage({ type: 'file', payload: { name: rawName, size: 0 } });
		}

		rawSize += plainChunk.byteLength;
		const out = toTransferable(plainChunk);
		postMessage({ type: 'fileChunk', payload: { name: rawName, chunk: out, size: rawSize } }, [out.buffer]);
	}

	while (true) {
		throwIfAborted();

		if (buffer.byteLength < cipherChunkSize) {
			const { value, done } = await reader.read();
			if (done) {
				if (buffer.byteLength > 0) {
					const decryptedFinal = sodium.crypto_secretstream_xchacha20poly1305_pull(ssState, buffer, null);
					if (!decryptedFinal || !decryptedFinal.message) {
						throw new Error('Failed to decrypt final chunk: bad key or corrupted data.');
					}
					handlePlaintextChunk(decryptedFinal.message);
				}
				break;
			}

			bytesReceived += value.byteLength;

			const next = new Uint8Array(buffer.byteLength + value.byteLength);
			next.set(buffer, 0);
			next.set(value, buffer.byteLength);
			buffer = next;
		}

		if (buffer.byteLength >= cipherChunkSize) {
			const cipher = buffer.subarray(0, cipherChunkSize);
			const decrypted = sodium.crypto_secretstream_xchacha20poly1305_pull(ssState, cipher, null);
			if (!decrypted || !decrypted.message) {
				throw new Error('Failed to decrypt chunk: bad key or corrupted data.');
			}

			handlePlaintextChunk(decrypted.message);

			const now = performance.now();
			if (now - lastEmittedAt >= PROGRESS_INTERVAL_MS) {
				lastEmittedAt = now;
				emitProgress(bytesReceived, contentLength, isWrapped ? 'unzipping' : 'decrypting');
			}

			buffer = buffer.subarray(cipherChunkSize);
		}
	}

	emitProgress(bytesReceived, contentLength, isWrapped ? 'unzipping' : 'decrypting');

	if (isWrapped) {
		unzip.push(new Uint8Array(0), true);
		if (streamError) {
			throw new Error(`Could not parse encrypted container: ${streamError?.message ?? String(streamError)}`);
		}
	} else {
		if (!rawStarted) {
			postMessage({ type: 'file', payload: { name: rawName, size: 0 } });
		}
		postMessage({ type: 'fileEnd', payload: { name: rawName, size: rawSize } });
	}

	postMessage({ type: 'done', payload: { bytesReceived } });
}

function sniffExtension(bytes) {
	if (!bytes || bytes.byteLength < 4) return null;
	// PDF: %PDF-
	if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'pdf';
	// PNG: \x89PNG\r\n\x1a\n
	if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png';
	// JPEG: FF D8 FF
	if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
	// GIF: GIF8
	if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return 'gif';
	// WEBP: RIFF....WEBP
	if (bytes.byteLength >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'webp';
	// ZIP / Office XML: PK\x03\x04
	if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) return 'zip';
	// 7z: 37 7A BC AF 27 1C
	if (bytes.byteLength >= 6 && bytes[0] === 0x37 && bytes[1] === 0x7a && bytes[2] === 0xbc && bytes[3] === 0xaf && bytes[4] === 0x27 && bytes[5] === 0x1c) return '7z';
	// MP4: offset 4 'ftyp'
	if (bytes.byteLength >= 8 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) return 'mp4';
	// MP3: ID3
	if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return 'mp3';
	// WebM / MKV: 1A 45 DF A3
	if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return 'webm';
	// WAV: RIFF....WAVE
	if (bytes.byteLength >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x41 && bytes[10] === 0x56 && bytes[11] === 0x45) return 'wav';
	// JSON or text
	if (bytes[0] === 0x7b || bytes[0] === 0x5b) {
		try {
			const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, Math.min(bytes.byteLength, 512)));
			if (text.trim().startsWith('{') || text.trim().startsWith('[')) return 'json';
		} catch {}
	}
	return null;
}
