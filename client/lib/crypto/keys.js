// CEK key management
export const CEK_BYTES = 32;

export function generateCEK() {
	return crypto.getRandomValues(new Uint8Array(CEK_BYTES));
}

export function encodeBase64Url(bytes) {
	return btoa(String.fromCharCode(...bytes))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');
}

export function decodeBase64Url(str) {
	const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
	const padded = b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), '=');
	return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

export const encodeCEK = encodeBase64Url;
export const decodeCEK = decodeBase64Url;
