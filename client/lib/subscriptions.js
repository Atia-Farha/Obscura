import api from './api';

export async function getMyTier() {
	const { data } = await api.get('/api/v1/subscriptions/tier');
	return data;
}

export async function createCheckoutSession() {
	const { data } = await api.post('/api/v1/subscriptions/checkout');
	return data;
}

export async function createPortalSession(flow) {
	const { data } = await api.post('/api/v1/subscriptions/portal', { flow });
	return data;
}

export async function toggleAutoRenewal(cancel = true) {
	const { data } = await api.post('/api/v1/subscriptions/cancel', { cancel });
	return data;
}

