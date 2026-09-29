// Small formatting + token helpers used by the share page UI.

export function formatBytes(bytes) {
	if (!Number.isFinite(bytes) || bytes < 0) return '0 B';

	const units = ['B', 'KB', 'MB', 'GB', 'TB'];
	let value = bytes;
	let unitIndex = 0;

	while (value >= 1024 && unitIndex < units.length - 1) {
		value /= 1024;
		unitIndex += 1;
	}

	const decimals = value >= 100 || unitIndex === 0 ? 0 : value >= 10 ? 1 : 2;

	return `${value.toFixed(decimals)} ${units[unitIndex]}`;
}

// Format an hours+minutes pair into a compact "1h 30m" string.
// Falls back to whichever unit is non-zero; returns "0m" when both are 0.
export function formatDuration(hours, minutes) {
	const h = Math.max(0, Math.floor(Number(hours) || 0));
	const m = Math.max(0, Math.floor(Number(minutes) || 0));

	if (h === 0 && m === 0) return '0m';
	if (h === 0) return `${m}m`;
	if (m === 0) return `${h}h`;
	return `${h}h ${m}m`;
}

// Generate a base62 random token of `len` characters. Used for the
// mock share URL — never use this for anything security-sensitive.
const BASE62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function generateToken(len = 10) {
	const length = Math.max(1, Math.floor(len));
	let out = '';
	for (let i = 0; i < length; i += 1) {
		out += BASE62[Math.floor(Math.random() * BASE62.length)];
	}
	return out;
}
