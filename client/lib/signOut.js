'use client';

import { signOut } from './auth-client';

export async function performSignOut({ onError } = {}) {
	const { error } = await signOut();
	if (error) {
		onError?.(error);
		return { error };
	}
	return { error: null };
}
