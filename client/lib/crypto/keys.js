import { getSodium } from './sodium.js';

export const CEK_BYTES = 32;

export async function generateCEK() {
	const sodium = await getSodium();
	return sodium.crypto_secretbox_keygen();
}

export async function encodeCEK(bytes) {
	const sodium = await getSodium();
	return sodium.to_base64(bytes, sodium.base64_variants.URLSAFE_NO_PADDING);
}

export async function decodeCEK(b64) {
	if (!b64) throw new Error('Missing CEK fragment in share URL.');
	const sodium = await getSodium();
	const decoded = sodium.from_base64(b64, sodium.base64_variants.URLSAFE_NO_PADDING);
	if (decoded.byteLength !== CEK_BYTES) {
		throw new Error(`Invalid CEK length: expected ${CEK_BYTES}, got ${decoded.byteLength}.`);
	}
	return decoded;
}
