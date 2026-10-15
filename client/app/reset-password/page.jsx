'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';

import AuthShell, { AuthShellHeading } from '../../components/layouts/AuthShell';
import FullPageLoader from '../../components/ui/FullPageLoader';

function ResetPasswordFallback() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const token = searchParams.get('token');

	useEffect(() => {
		if (token) {
			router.replace(`/reset-password/${encodeURIComponent(token.trim())}`);
		}
	}, [token, router]);

	if (token) {
		return <FullPageLoader />;
	}

	return (
		<AuthShell>
			<AuthShellHeading title="Invalid reset link" description="This password reset link is missing a token or has expired." />
			<div className="mt-6">
				<Link href="/" className="btn-primary w-full">
					Go home
				</Link>
			</div>
		</AuthShell>
	);
}

export default function ResetPasswordIndexPage() {
	return (
		<Suspense fallback={<FullPageLoader />}>
			<ResetPasswordFallback />
		</Suspense>
	);
}
