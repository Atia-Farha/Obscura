'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import AuthShell, { AuthShellHeading } from '../components/layouts/AuthShell';

export default function Error({ error, reset }) {
	const router = useRouter();

	useEffect(() => {
		console.error('App error boundary caught:', error);
	}, [error]);

	// `reset` is provided by Next.js's error boundary and is intentionally
	// not surfaced as a UI action on this page.
	void reset;

	return (
		<AuthShell>
			<AuthShellHeading title="Something went wrong" description="An unexpected error occurred. Return to the home page to continue." />
			<div className="mt-6">
				<button type="button" onClick={() => router.push('/')} className="btn-primary w-full">
					Go home
				</button>
			</div>
		</AuthShell>
	);
}
