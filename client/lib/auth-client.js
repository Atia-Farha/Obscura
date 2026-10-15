const authBaseURL = typeof window !== 'undefined' ? window.location.origin : API_BASE_URL;

export const authClient = createAuthClient({
	baseURL: authBaseURL,
	fetchOptions: {
		credentials: 'include',
	},
});