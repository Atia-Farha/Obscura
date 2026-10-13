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

export function formatBytesCompact(bytes) {
	if (!bytes && bytes !== 0) return '—';
	const gb = bytes / (1024 * 1024 * 1024);
	if (gb >= 1) return `${gb % 1 === 0 ? gb : gb.toFixed(1)} GB`;
	const mb = bytes / (1024 * 1024);
	return `${mb % 1 === 0 ? mb : mb.toFixed(0)} MB`;
}

export function formatDuration(hours, minutes) {
	const h = Math.max(0, Math.floor(Number(hours) || 0));
	const m = Math.max(0, Math.floor(Number(minutes) || 0));

	if (h === 0 && m === 0) return '0m';
	if (h === 0) return `${m}m`;
	if (m === 0) return `${h}h`;
	return `${h}h ${m}m`;
}

export function formatHours(hours) {
	if (!hours && hours !== 0) return '—';
	if (hours >= 24 * 7) return `${Math.round(hours / 24 / 7)} week${hours / 24 / 7 > 1 ? 's' : ''}`;
	if (hours >= 24) return `${Math.round(hours / 24)} day${hours / 24 > 1 ? 's' : ''}`;
	return `${hours} hour${hours !== 1 ? 's' : ''}`;
}
