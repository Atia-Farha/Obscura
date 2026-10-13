'use client';

import { useCallback, useRef, useState } from 'react';
import { getSodium } from '../crypto/sodium.js';
import {
	MAGIC,
	FORMAT_VERSION,
	CHUNK_SIZE_LOG2,
	PLAINTEXT_CHUNK_SIZE,
	CRYPTO_ABYTES,
	SECRETSTREAM_HEADER_BYTES,
	OBJECT_HEADER_SIZE,
} from '../crypto/format.js';

export function useDownloadShare() {
	const abortControllerRef = useRef(null);
	const [status, setStatus] = useState('idle');
	const [bytesProcessed, setBytesProcessed] = useState(0);
	const [totalBytes, setTotalBytes] = useState(0);
	const [result, setResult] = useState(null);
	const [error, setError] = useState(null);

	const abort = useCallback(() => {
		if (abortControllerRef.current) {
			abortControllerRef.current.abort();
			abortControllerRef.current = null;
		}
		setStatus('idle');
	}, []);

	const download = useCallback(async ({ url, cekBytes }) => {
		setStatus('fetching');
		setError(null);
		setBytesProcessed(0);
		setTotalBytes(0);
		setResult(null);

		const abortController = new AbortController();
		abortControllerRef.current = abortController;

		try {
			if (!(cekBytes instanceof Uint8Array) || cekBytes.length !== 32) {
				throw new Error('Invalid CEK: expected 32 bytes.');
			}

			console.log('[Obscura] 1. Downloading encrypted file from Cloud...');
			const res = await fetch(url, { signal: abortController.signal });
			if (!res.ok) throw new Error(`Failed to fetch file: HTTP ${res.status}`);
			if (!res.body) throw new Error('Empty response body.');

			setStatus('streaming');
			console.log('[Obscura] 2. Decrypting stream with Libsodium...');
			const reader = res.body.getReader();

			const headerBuf = new Uint8Array(OBJECT_HEADER_SIZE);
			let headerFilled = 0;
			let carry = new Uint8Array(0);

			while (headerFilled < headerBuf.byteLength) {
				if (abortController.signal.aborted) return;
				const { value, done } = await reader.read();
				if (done) throw new Error('Encrypted blob truncated: missing object header.');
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
			if (headerBuf[4] !== FORMAT_VERSION) throw new Error(`Unsupported format version: ${headerBuf[4]}`);
			if (headerBuf[6] !== CHUNK_SIZE_LOG2) throw new Error(`Unsupported chunk size: ${headerBuf[6]}`);

			const ssHeader = headerBuf.subarray(8, 8 + SECRETSTREAM_HEADER_BYTES);
			const sodium = await getSodium();
			const pullRes = sodium.crypto_secretstream_xchacha20poly1305_init_pull(ssHeader, cekBytes);
			const ssState = typeof pullRes === 'object' && pullRes?.state ? pullRes.state : pullRes;

			const cipherChunkSize = PLAINTEXT_CHUNK_SIZE + CRYPTO_ABYTES;
			let buffer = carry.byteLength > 0 ? new Uint8Array(carry) : new Uint8Array(0);
			const decryptedChunks = [];
			let processed = 0;

			while (true) {
				if (abortController.signal.aborted) return;

				if (buffer.byteLength < cipherChunkSize) {
					const { value, done } = await reader.read();
					if (done) {
						if (buffer.byteLength > 0) {
							const decryptedFinal = sodium.crypto_secretstream_xchacha20poly1305_pull(ssState, buffer, null);
							if (!decryptedFinal || !decryptedFinal.message) {
								throw new Error('Failed to decrypt final chunk: bad key or corrupted data.');
							}
							if (decryptedFinal.message.byteLength > 0) {
								decryptedChunks.push(decryptedFinal.message);
								processed += decryptedFinal.message.byteLength;
								setBytesProcessed(processed);
							}
						}
						break;
					}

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

					if (decrypted.message.byteLength > 0) {
						decryptedChunks.push(decrypted.message);
						processed += decrypted.message.byteLength;
						setBytesProcessed(processed);
					}

					buffer = buffer.subarray(cipherChunkSize);
				}
			}

			// সব ডিক্রিপ্ট করা বাইট একত্রিত করা
			const totalDecryptedLength = decryptedChunks.reduce((acc, c) => acc + c.byteLength, 0);
			if (totalDecryptedLength === 0) {
				throw new Error('Decrypted file is empty.');
			}

			const fullZipBytes = new Uint8Array(totalDecryptedLength);
			let offset = 0;
			for (const chunk of decryptedChunks) {
				fullZipBytes.set(chunk, offset);
				offset += chunk.byteLength;
			}

			// ফাইল চেক: ১টি ফাইল হলে সরাসরি ফাইল দেবে, একাধিক হলে জিপ দেবে
			const fflate = await import('fflate');
			let unzipped = null;
			try {
				unzipped = fflate.unzipSync(fullZipBytes);
			} catch (zipErr) {
				console.warn('[Obscura] unzipSync warning:', zipErr);
			}

			if (unzipped && Object.keys(unzipped).length === 1) {
				const singleName = Object.keys(unzipped)[0];
				const singleBlob = new Blob([unzipped[singleName]]);
				console.log('[Obscura] 3. Decrypted single file successfully:', singleName);
				setResult({ blob: singleBlob, fileName: singleName });
			} else {
				const zipBlob = new Blob([fullZipBytes], { type: 'application/zip' });
				const count = unzipped ? Object.keys(unzipped).length : 'multiple';
				console.log(`[Obscura] 3. Decrypted zip archive (${count} files).`);
				setResult({ blob: zipBlob, fileName: 'shared-files.zip' });
			}

			setStatus('ready');
		} catch (err) {
			if (err?.name === 'AbortError' || abortController.signal.aborted) {
				console.log('[Obscura] Download aborted by user.');
				return;
			}
			console.error('[Obscura] Decryption failed:', err);
			setError(err);
			setStatus('error');
		} finally {
			abortControllerRef.current = null;
		}
	}, []);

	const reset = useCallback(() => {
		setStatus('idle');
		setError(null);
		setResult(null);
		setBytesProcessed(0);
		setTotalBytes(0);
	}, []);

	return { status, bytesProcessed, totalBytes, result, error, download, abort, reset };
}
