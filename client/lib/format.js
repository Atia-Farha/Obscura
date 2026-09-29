// Format utilities
const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];
const UNIT_SIZE = 1024;

export function formatBytes(bytes) {
	if (!Number.isFinite(bytes) || bytes < 0) return '0 B';

	let val = bytes;
	let i = 0;
	while (val >= UNIT_SIZE && i < UNITS.length - 1) {
		val /= UNIT_SIZE;
		i++;
	}

	const decimals = i === 0 || val >= 100 ? 0 : val >= 10 ? 1 : 2;
	return `${val.toFixed(decimals)} ${UNITS[i]}`;
}

export function formatDuration(hours, minutes) {
	const h = Math.max(0, Math.floor(Number(hours) || 0));
	const m = Math.max(0, Math.floor(Number(minutes) || 0));

	if (h === 0 && m === 0) return '0m';
	if (h === 0) return `${m}m`;
	if (m === 0) return `${h}h`;
	return `${h}h ${m}m`;
}

const BASE62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function generateToken(len = 10) {
	const bytes = crypto.getRandomValues(new Uint8Array(Math.max(1, len)));
	return Array.from(bytes, (b) => BASE62[b % 62]).join('');
}
