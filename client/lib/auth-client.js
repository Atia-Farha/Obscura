import { createAuthClient } from 'better-auth/react';
import { API_BASE_URL } from './env';

const authBaseURL = typeof window !== 'undefined' ? window.location.origin : API_BASE_URL;

export const authClient = createAuthClient({
	baseURL: authBaseURL,
	fetchOptions: {
		credentials: 'include',
	},
});

export const { signIn, signUp, signOut, useSession, resetPassword } = authClient;
