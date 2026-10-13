import { Zip, ZipPassThrough } from 'fflate';
import { getSodium } from '../crypto/sodium.js';
import { PLAINTEXT_CHUNK_SIZE, CRYPTO_ABYTES, PART_SIZE, SECRETSTREAM_HEADER_BYTES, encodeObjectHeader } from '../crypto/format.js';

export async function runPipelineMain({ files, cekBytes, onProgress, onPart, isAborted, wrap = true }) {
	if (!files?.length) throw new Error('No files provided to pipeline.');
	if (!(cekBytes instanceof Uint8Array) || cekBytes.length !== 32) {
		throw new Error('Invalid CEK: expected Uint8Array(32).');
	}

	const sodium = await getSodium();
	const totalBytes = files.reduce((sum, f) => sum + (f.size || 0), 0);

	const ssInit = sodium.crypto_secretstream_xchacha20poly1305_init_push(cekBytes);
	const ssHeader = ssInit.header;
	const ssState = typeof ssInit === 'object' && ssInit.state ? ssInit.state : ssInit;

	if (ssHeader.byteLength !== SECRETSTREAM_HEADER_BYTES) {
		throw new Error(`Unexpected secretstream header size: ${ssHeader.byteLength}`);
	}

	const TAG_MSG = sodium.crypto_secretstream_xchacha20poly1305_TAG_MESSAGE;
	const TAG_FINAL = sodium.crypto_secretstream_xchacha20poly1305_TAG_FINAL;

	const objectHeader = encodeObjectHeader(ssHeader, { wrapped: wrap });
	const plainBuf = new Uint8Array(PLAINTEXT_CHUNK_SIZE);
	const partBuf = new Uint8Array(PART_SIZE);
	let plainFill = 0;
	let partFill = 0;
	let partNumber = 1;
	let totalCiphertextBytes = 0;
	let headerWritten = 0;
	let bytesPlaintext = 0;

	const throwIfAborted = () => {
		if (isAborted()) throw new Error('Aborted');
	};

	function flushPart(data, isFinal) {
		totalCiphertextBytes += data.byteLength;
		onPart?.(partNumber++, new Blob([data]), isFinal);
	}

	function feedCiphertext(data) {
		let offset = 0;
		while (offset < data.byteLength) {
			const space = PART_SIZE - partFill;
			const take = Math.min(space, data.byteLength - offset);
			partBuf.set(data.subarray(offset, offset + take), partFill);
			partFill += take;
			offset += take;

			if (partFill === PART_SIZE) {
				flushPart(partBuf.subarray(0, PART_SIZE), false);
				partFill = 0;
			}
		}
	}

	function encryptChunk(plain, isFinal) {
		throwIfAborted();
		const tag = isFinal ? TAG_FINAL : TAG_MSG;
		const cipher = sodium.crypto_secretstream_xchacha20poly1305_push(ssState, plain, null, tag);

		if (cipher.byteLength !== plain.byteLength + CRYPTO_ABYTES) {
			throw new Error(`Unexpected ciphertext size: ${cipher.byteLength}`);
		}

		if (!headerWritten) {
			feedCiphertext(objectHeader);
			headerWritten = 1;
		}

		feedCiphertext(cipher);
	}

	function feedPlaintext(bytes) {
		let offset = 0;
		while (offset < bytes.byteLength) {
			const space = PLAINTEXT_CHUNK_SIZE - plainFill;
			const take = Math.min(space, bytes.byteLength - offset);
			plainBuf.set(bytes.subarray(offset, offset + take), plainFill);
			plainFill += take;
			offset += take;

			if (plainFill === PLAINTEXT_CHUNK_SIZE) {
				encryptChunk(plainBuf, false);
				plainFill = 0;
			}
		}
		bytesPlaintext += bytes.byteLength;
	}

	function yieldToMain() {
		return new Promise((resolve) => setTimeout(resolve, 0));
	}

	if (!wrap && files.length === 1) {
		const file = files[0];
		throwIfAborted();
		const reader = file.stream().getReader();

		while (true) {
			throwIfAborted();
			const { done, value } = await reader.read();
			if (done) break;
			feedPlaintext(value);
			onProgress?.(bytesPlaintext, totalBytes);
			await yieldToMain();
		}
	} else {
		await new Promise((resolve, reject) => {
			let pending = Promise.resolve();
			const zip = new Zip((err, data) => {
				if (err) {
					pending = pending.then(() => {
						throw err;
					});
					return;
				}
				pending = pending
					.then(() => feedPlaintext(data))
					.then(() => {
						if (isAborted()) throw new Error('Aborted');
					});
			});

			(async () => {
				try {
					for (const file of files) {
						throwIfAborted();
						const entry = new ZipPassThrough(file.name);
						zip.add(entry);
						const reader = file.stream().getReader();

						while (true) {
							throwIfAborted();
							const { done, value } = await reader.read();
							if (done) break;
							entry.push(value, false);
							bytesPlaintext += value.byteLength;
							onProgress?.(bytesPlaintext, totalBytes);
						}

						entry.push(new Uint8Array(0), true);

						await yieldToMain();
					}

					zip.end();
					await pending;
					resolve();
				} catch (err) {
					reject(err);
				}
			})();
		});
	}

	encryptChunk(plainFill ? plainBuf.subarray(0, plainFill) : new Uint8Array(0), true);
	if (partFill) {
		flushPart(partBuf.subarray(0, partFill), true);
	}

	return { partCount: partNumber - 1, objectSize: totalCiphertextBytes };
}
