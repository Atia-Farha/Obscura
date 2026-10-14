import api from './api';

export async function updateMe({ name }) {
	const { data: payload } = await api.patch('/api/v1/user/me', { name });
	return payload;
}

export async function deleteMe({ password }) {
	const { data: payload } = await api.delete('/api/v1/user/me', { data: { password } });
	return payload;
}
