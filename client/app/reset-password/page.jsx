'use client';

import Link from 'next/link';

import AuthShell, { AuthShellHeading } from '../../components/layouts/AuthShell';

export default function ResetPasswordIndexPage() {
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
