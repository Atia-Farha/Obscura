// Pipeline Web Worker
import { Zip, ZipPassThrough } from 'fflate';
import { getSodium } from '../crypto/sodium.js';
import { PLAINTEXT_CHUNK_SIZE, CRYPTO_ABYTES, PART_SIZE, SECRETSTREAM_HEADER_BYTES, encodeObjectHeader } from '../crypto/format.js';

let aborted = false;

self.onmessage = async (event) => {
	const { type, payload } = event.data ?? {};
	if (type === 'abort') {
		aborted = true;
	} else if (type === 'start') {
		aborted = false;
		try {
			await runPipeline(payload.files, payload.cekBytes);
		} catch (err) {
			if (!aborted) self.postMessage({ type: 'error', payload: { message: err?.message ?? String(err) } });
		}
	}
};

const throwIfAborted = () => {
	if (aborted) throw new Error('Aborted');
};

async function runPipeline(files, cekBytes) {
	if (!files?.length) throw new Error('No files provided to pipeline.');
	if (!(cekBytes instanceof Uint8Array) || cekBytes.length !== 32) {
		throw new Error('Invalid CEK: expected Uint8Array(32).');
	}

	const sodium = await getSodium();
	const totalBytes = files.reduce((sum, f) => sum + (f.size || 0), 0);
	let bytesZipped = 0;

	const { state: ssState, header: ssHeader } = sodium.crypto_secretstream_xchacha20poly1305_init_push(cekBytes);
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
	let headerWritten = false;

	// Split `bytes` into fixed-size chunks; calls `onChunk` for each full chunk,
	// and returns any leftover bytes that didn't fit.
	function chunk(bytes, size, onChunk) {
		let offset = 0;
		while (offset + size <= bytes.byteLength) {
			onChunk(bytes.subarray(offset, offset + size));
			offset += size;
		}
		return bytes.subarray(offset);
	}

	const flushPart = async (data, isFinal) => {
		totalCiphertextBytes += data.byteLength;
		self.postMessage({
			type: 'part',
			payload: { partNumber: partNumber++, blob: new Blob([data]), isFinal },
		});
	};

	const encryptChunk = async (plain, isFinal) => {
		throwIfAborted();
		const tag = isFinal ? TAG_FINAL : TAG_MSG;
		const cipher = sodium.crypto_secretstream_xchacha20poly1305_push(ssState, plain, null, tag);
		if (cipher.byteLength !== plain.byteLength + CRYPTO_ABYTES) {
			throw new Error(`Unexpected ciphertext size: ${cipher.byteLength}`);
		}
		// Prepend the object header on the very first emitted bytes.
		const payload = headerWritten ? cipher : concat(objectHeader, cipher);
		headerWritten = true;

		let pending = payload;
		while (pending.byteLength >= PART_SIZE) {
			await flushPart(pending.subarray(0, PART_SIZE), false);
			pending = pending.subarray(PART_SIZE);
		}
		partBuf.set(pending, 0);
		partFill = pending.byteLength;
	};

	const feedPlaintext = async (bytes) => {
		const leftover = chunk(bytes, PLAINTEXT_CHUNK_SIZE, async (full) => {
			const { fill } = append(plainBuf, plainFill, full);
			plainFill = fill;
			await encryptChunk(plainBuf.subarray(0, plainFill), false);
			plainFill = 0;
		});
		const { fill } = append(plainBuf, plainFill, leftover);
		plainFill = fill;
	};

	await new Promise((resolve, reject) => {
		const zip = new Zip((err, chunk) => {
			if (err) return reject(err);
			feedPlaintext(chunk).then(() => {
				if (aborted) reject(new Error('Aborted'));
			}, reject);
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
						self.postMessage({
							type: 'progress',
							payload: { bytesProcessed: bytesZipped, totalBytes },
						});
					}
					entry.push(new Uint8Array(0), true);
				}
				zip.end();
			} catch (err) {
				reject(err);
			}
		})();

		setTimeout(resolve, 0);
	});

	// Emit final ciphertext (forces the FINAL tag) then any tail bytes.
	await encryptChunk(plainFill ? plainBuf.subarray(0, plainFill) : new Uint8Array(0), true);
	if (partFill) await flushPart(partBuf.subarray(0, partFill), true);

	self.postMessage({
		type: 'done',
		payload: { partCount: partNumber - 1, objectSize: totalCiphertextBytes },
	});
}

// Append `src` into `dst` starting at `fill`. Returns new fill (capped at dst.length).
function append(dst, fill, src) {
	const take = Math.min(dst.byteLength - fill, src.byteLength);
	dst.set(src.subarray(0, take), fill);
	return { fill: fill + take };
}

// Concatenate two Uint8Arrays.
function concat(a, b) {
	const out = new Uint8Array(a.byteLength + b.byteLength);
	out.set(a, 0);
	out.set(b, a.byteLength);
	return out;
}
