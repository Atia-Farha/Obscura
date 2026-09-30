import api from './api';

export async function initiateShare({ fileCount, expectedSize, expiryHours, maxUses }) {
	const { data } = await api.post('/api/v1/shares', {
		fileCount,
		expectedSize,
		expiryHours,
		maxUses: maxUses ?? null,
	});
	return data;
}

export async function fetchShares(url) {
	const { data } = await api.get(url);
	return data;
}

export async function completeShare(shareId, { parts, objectSize }) {
	const { data } = await api.post(`/api/v1/shares/${shareId}/complete`, {
		objectSize,
		parts,
	});
	return data;
}

export async function revokeShare(shareId) {
	const { data } = await api.post(`/api/v1/shares/${shareId}/revoke`);
	return data;
}
