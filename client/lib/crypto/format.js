// Object header constants
export const MAGIC = new Uint8Array([0x4f, 0x42, 0x53, 0x43]);
export const FORMAT_VERSION = 0x01;
export const FLAGS = 0x00;
export const CHUNK_SIZE_LOG2 = 20;
export const PLAINTEXT_CHUNK_SIZE = 1 << CHUNK_SIZE_LOG2;
export const CRYPTO_ABYTES = 17;
export const CIPHERTEXT_CHUNK_SIZE = PLAINTEXT_CHUNK_SIZE + CRYPTO_ABYTES;
export const SECRETSTREAM_HEADER_BYTES = 24;
export const OBJECT_HEADER_SIZE = 4 + 1 + 1 + 1 + 1 + SECRETSTREAM_HEADER_BYTES;
export const PART_SIZE = 16 * 1024 * 1024;

// Header codec
export function encodeObjectHeader(secretstreamHeader) {
	if (secretstreamHeader.byteLength !== SECRETSTREAM_HEADER_BYTES) {
		throw new Error(`encodeObjectHeader: expected ${SECRETSTREAM_HEADER_BYTES} bytes, got ${secretstreamHeader.byteLength}`);
	}

	const buf = new Uint8Array(OBJECT_HEADER_SIZE);
	buf.set(MAGIC, 0);
	buf.set([FORMAT_VERSION, FLAGS, CHUNK_SIZE_LOG2, 0x00], 4);
	buf.set(secretstreamHeader, 8);
	return buf;
}

export function decodeObjectHeader(buf) {
	if (buf.byteLength < OBJECT_HEADER_SIZE) {
		throw new Error(`decodeObjectHeader: buffer too short (${buf.byteLength} < ${OBJECT_HEADER_SIZE})`);
	}

	if (MAGIC.some((b, i) => buf[i] !== b)) {
		throw new Error('decodeObjectHeader: invalid magic bytes — not an Obscura object');
	}

	if (buf[4] !== FORMAT_VERSION) {
		throw new Error(`decodeObjectHeader: unsupported version 0x${buf[4].toString(16)}`);
	}

	return {
		version: buf[4],
		chunkSizeLog2: buf[6],
		secretstreamHeader: buf.slice(8, 8 + SECRETSTREAM_HEADER_BYTES),
	};
}

// Size estimation
export function estimateObjectSize(plaintextSize) {
	const chunkCount = Math.max(1, Math.ceil(plaintextSize / PLAINTEXT_CHUNK_SIZE));
	return OBJECT_HEADER_SIZE + plaintextSize + chunkCount * CRYPTO_ABYTES;
}
