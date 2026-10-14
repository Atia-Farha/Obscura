'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';

import AuthShell, { AuthShellHeading } from '../../components/layouts/AuthShell';
import FullPageLoader from '../../components/ui/FullPageLoader';
import { authClient, useSession } from '../../lib/auth-client';
import { formatErrorMessage } from '../../lib/formatError';
import { performSignOut } from '../../lib/signOut';

function VerifyEmailInner() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { data: session, isPending, refetch } = useSession();

	const tokenParam = searchParams.get('token');
	const emailParam = searchParams.get('email');
	const displayEmail = emailParam || session?.user?.email;

	const [isChecking, setIsChecking] = useState(false);
	const [isResending, setIsResending] = useState(false);
	const [isSigningOut, setIsSigningOut] = useState(false);

	useEffect(() => {
		if (!tokenParam) return;
		const targetUrl = `/api/auth/verify-email?token=${encodeURIComponent(tokenParam)}&callbackURL=${encodeURIComponent('/login?verified=true')}`;
		window.location.replace(targetUrl);
	}, [tokenParam]);

	useEffect(() => {
		if (isPending || !session || tokenParam) return;
		if (session.user?.emailVerified) {
			router.replace('/dashboard');
		}
	}, [isPending, session, tokenParam, router]);

	useEffect(() => {
		if (!tokenParam && !displayEmail && !isPending && !session) {
			router.replace('/login');
		}
	}, [tokenParam, displayEmail, isPending, session, router]);

	async function handleCheckVerification() {
		if (isChecking) return;
		setIsChecking(true);
		const promise = refetch().then(({ data: refreshed }) => {
			if (refreshed?.user?.emailVerified) {
				router.replace('/dashboard');
				return;
			}
			throw new Error('NOT_VERIFIED');
		});

		await toast.promise(promise, {
			loading: 'Checking…',
			error: (err) => {
				if (err?.message === 'NOT_VERIFIED') {
					return 'Email is not verified yet.';
				}
				return formatErrorMessage(err, 'Could not check verification status.');
			},
			finally: () => setIsChecking(false),
		});
	}

	async function handleResend() {
		if (isResending) return;
		if (!displayEmail) {
			toast.error('No email address to resend to.');
			return;
		}
		setIsResending(true);

		const promise = authClient.sendVerificationEmail({ email: displayEmail, callbackURL: '/login?verified=true' }).then(({ error }) => {
			if (error) throw error;
		});

		await toast.promise(promise, {
			loading: 'Sending…',
			success: 'Verification email sent.',
			error: (err) => formatErrorMessage(err, 'Could not resend verification email.'),
			finally: () => setIsResending(false),
		});
	}

	async function handleLogout() {
		if (isSigningOut) return;
		setIsSigningOut(true);
		const promise = performSignOut().then(({ error }) => {
			if (error) throw error;
		});

		await toast.promise(promise, {
			loading: 'Signing out…',
			success: () => {
				router.replace('/login');
				return 'Signed out.';
			},
			error: (err) => formatErrorMessage(err, 'Could not sign out.'),
			finally: () => setIsSigningOut(false),
		});
	}

	if (tokenParam) {
		return (
			<AuthShell>
				<AuthShellHeading title="Verifying your email" description="One moment." />
			</AuthShell>
		);
	}

	if (!displayEmail && (isPending || !session)) {
		return <FullPageLoader />;
	}

	if (session?.user?.emailVerified) {
		return null;
	}

	const isGmail = displayEmail?.toLowerCase().endsWith('@gmail.com');

	return (
		<AuthShell>
			<AuthShellHeading title="Verify your email" description={`We sent a verification link to ${displayEmail}. The link expires in 1 hour.`} />

			<div className="mt-6 space-y-2">
				<button type="button" onClick={handleCheckVerification} disabled={isChecking} className="btn-primary w-full">
					I&apos;ve verified my email
				</button>

				<button type="button" onClick={handleResend} disabled={isResending} className="btn-secondary w-full">
					Resend verification email
				</button>

				{isGmail && (
					<a href="https://mail.google.com" target="_blank" rel="noreferrer" className="btn-secondary w-full">
						Open Gmail
					</a>
				)}
			</div>

			<button type="button" onClick={handleLogout} disabled={isSigningOut} className="mt-6 text-[12px] text-secondary hover:text-primary disabled:opacity-50">
				Log out
			</button>
		</AuthShell>
	);
}

export default function VerifyEmailPage() {
	return (
		<Suspense fallback={<FullPageLoader />}>
			<VerifyEmailInner />
		</Suspense>
	);
}
