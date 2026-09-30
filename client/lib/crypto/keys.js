// CEK is 32 bytes of CSPRNG-generated entropy.
import { getSodium } from './sodium.js';

export const CEK_BYTES = 32;

export function generateCEK() {
	return crypto.getRandomValues(new Uint8Array(CEK_BYTES));
}

export async function encodeCEK(bytes) {
	const sodium = await getSodium();
	return sodium.to_base64(bytes, sodium.base64_variants.URLSAFE_NO_PADDING);
}
