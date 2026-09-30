// Wraps the share endpoints. All functions return the `data` payload; errors
// bubble as normalised Error instances from the Axios interceptor in lib/api.js.
import api from './api';

/**
 * @param {object} params
 * @param {number} params.fileCount     – number of files in the archive
 * @param {number} params.expectedSize  – total plaintext bytes (pre-encryption)
 * @param {number} params.expiryHours   – link lifetime in hours
 * @param {number|null} params.maxUses  – null = unlimited
 * @returns {Promise<{ shareId, uploadId, partSize, partUrls, expiresAt }>}
 */
export async function initiateShare({ fileCount, expectedSize, expiryHours, maxUses }) {
	const { data } = await api.post('/api/v1/shares', {
		fileCount,
		expectedSize,
		expiryHours,
		maxUses: maxUses ?? null,
	});
	return data;
}

/**
 * Paginated list of the authenticated user's shares. Intended for use as an
 * SWR fetcher — receives the SWR key string directly.
 * @param {string} url – SWR key, e.g. "/api/v1/shares?status=ACTIVE&limit=20"
 * @returns {Promise<{ shares, nextCursor, total }>}
 */
export async function fetchShares(url) {
	const { data } = await api.get(url);
	return data;
}

/**
 * Finalise the multipart upload after all parts have been PUT to R2.
 * Field names use S3 convention (capital letters) as specified by the backend:
 *   { PartNumber: number, ETag: string }
 * @param {string} shareId
 * @param {object} payload
 * @param {{ PartNumber: number, ETag: string }[]} payload.parts
 * @param {number} payload.objectSize
 */
export async function completeShare(shareId, { parts, objectSize }) {
	const { data } = await api.post(`/api/v1/shares/${shareId}/complete`, {
		objectSize,
		parts,
	});
	return data;
}

/** @param {string} shareId @returns {Promise<{ status: "REVOKED" }>} */
export async function revokeShare(shareId) {
	const { data } = await api.post(`/api/v1/shares/${shareId}/revoke`);
	return data;
}
