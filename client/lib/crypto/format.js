export const MAGIC = new Uint8Array([0x4f, 0x42, 0x53, 0x43]);
export const FORMAT_VERSION = 0x02;
export const FLAGS = {
	WRAPPED: 0x01,
};

export const CHUNK_SIZE_LOG2 = 20;
export const PLAINTEXT_CHUNK_SIZE = 1 << CHUNK_SIZE_LOG2;
export const CRYPTO_ABYTES = 17;
export const SECRETSTREAM_HEADER_BYTES = 24;
export const OBJECT_HEADER_SIZE = 4 + 1 + 1 + 1 + 1 + SECRETSTREAM_HEADER_BYTES;
export const PART_SIZE = 16 * 1024 * 1024;

export function encodeObjectHeader(secretstreamHeader, { wrapped = false } = {}) {
	if (secretstreamHeader.byteLength !== SECRETSTREAM_HEADER_BYTES) {
		throw new Error(`encodeObjectHeader: expected ${SECRETSTREAM_HEADER_BYTES} bytes, got ${secretstreamHeader.byteLength}`);
	}

	const flagsByte = wrapped ? FLAGS.WRAPPED : 0x00;
	const buf = new Uint8Array(OBJECT_HEADER_SIZE);
	buf.set(MAGIC, 0);
	buf.set([FORMAT_VERSION, flagsByte, CHUNK_SIZE_LOG2, 0x00], 4);
	buf.set(secretstreamHeader, 8);
	return buf;
}
