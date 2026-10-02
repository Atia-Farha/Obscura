import { Zip, ZipPassThrough } from 'fflate';
import { getSodium } from '../crypto/sodium.js';
import { PLAINTEXT_CHUNK_SIZE, CRYPTO_ABYTES, PART_SIZE, SECRETSTREAM_HEADER_BYTES, encodeObjectHeader } from '../crypto/format.js';

export async function runPipelineMain({ files, cekBytes, onProgress, onPart, isAborted }) {
	if (!files?.length) throw new Error('No files provided to pipeline.');
	if (!(cekBytes instanceof Uint8Array) || cekBytes.length !== 32) {
		throw new Error('Invalid CEK: expected Uint8Array(32).');
	}

	const sodium = await getSodium();
	const totalBytes = files.reduce((sum, f) => sum + (f.size || 0), 0);

	const ssState = sodium.crypto_secretstream_xchacha20poly1305_init_push(cekBytes);
	const ssHeader = ssState.header;
	if (ssHeader.byteLength !== SECRETSTREAM_HEADER_BYTES) {
		throw new Error(`Unexpected secretstream header size: ${ssHeader.byteLength}`);
	}

	const TAG_MSG = sodium.crypto_secretstream_xchacha20poly1305_TAG_MESSAGE;
	const TAG_FINAL = sodium.crypto_secretstream_xchacha20poly1305_TAG_FINAL;

	const objectHeader = encodeObjectHeader(ssHeader);
	const plainBuf = new Uint8Array(PLAINTEXT_CHUNK_SIZE);
	const partBuf = new Uint8Array(PART_SIZE);
	let plainFill = 0;
	let partFill = 0;
	let partNumber = 1;
	let totalCiphertextBytes = 0;
	let headerWritten = 0;
	let bytesZipped = 0;

	const throwIfAborted = () => {
		if (isAborted()) throw new Error('Aborted');
	};

	function chunk(bytes, size, onChunk) {
		let offset = 0;
		while (offset + size <= bytes.byteLength) {
			onChunk(bytes.subarray(offset, offset + size));
			offset += size;
		}
		return bytes.subarray(offset);
	}

	function flushPart(data, isFinal) {
		totalCiphertextBytes += data.byteLength;
		onPart?.(partNumber++, new Blob([data]), isFinal);
	}

	function encryptChunk(plain, isFinal) {
		throwIfAborted();
		const tag = isFinal ? TAG_FINAL : TAG_MSG;
		const cipher = sodium.crypto_secretstream_xchacha20poly1305_push(ssState, plain, null, tag);

		if (cipher.byteLength !== plain.byteLength + CRYPTO_ABYTES) {
			throw new Error(`Unexpected ciphertext size: ${cipher.byteLength}`);
		}

		const payload = headerWritten ? cipher : concat(objectHeader, cipher);
		headerWritten = 1;

		let pending = payload;
		while (pending.byteLength >= PART_SIZE) {
			flushPart(pending.subarray(0, PART_SIZE), false);
			pending = pending.subarray(PART_SIZE);
		}

		partBuf.set(pending, 0);
		partFill = pending.byteLength;
	}

	function feedPlaintext(bytes) {
		const leftover = chunk(bytes, PLAINTEXT_CHUNK_SIZE, (full) => {
			const { fill } = append(plainBuf, plainFill, full);
			plainFill = fill;
			encryptChunk(plainBuf.subarray(0, plainFill), false);
			plainFill = 0;
		});
		const { fill } = append(plainBuf, plainFill, leftover);
		plainFill = fill;
	}

	function yieldToMain() {
		return new Promise((resolve) => setTimeout(resolve, 0));
	}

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
						bytesZipped += value.byteLength;
						onProgress?.(bytesZipped, totalBytes);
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

	encryptChunk(plainFill ? plainBuf.subarray(0, plainFill) : new Uint8Array(0), true);
	if (partFill) flushPart(partBuf.subarray(0, partFill), true);

	return { partCount: partNumber - 1, objectSize: totalCiphertextBytes };
}

function append(dst, fill, src) {
	const take = Math.min(dst.byteLength - fill, src.byteLength);
	dst.set(src.subarray(0, take), fill);
	return { fill: fill + take };
}

function concat(a, b) {
	const out = new Uint8Array(a.byteLength + b.byteLength);
	out.set(a, 0);
	out.set(b, a.byteLength);
	return out;
}
