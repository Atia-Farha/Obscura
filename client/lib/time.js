const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

export function formatRelativeTime(isoString) {
	if (!isoString) return '—';
	const diffMs = new Date(isoString) - Date.now();
	const abs = Math.abs(diffMs);
	if (abs < 60_000) return diffMs < 0 ? 'just now' : 'in a moment';
	if (abs < 3_600_000) return rtf.format(Math.round(diffMs / 60_000), 'minute');
	if (abs < 86_400_000) return rtf.format(Math.round(diffMs / 3_600_000), 'hour');
	return rtf.format(Math.round(diffMs / 86_400_000), 'day');
}
