'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import FullPageLoader from '../../components/ui/FullPageLoader';
import Logo from '../../components/ui/Logo';
import { authClient, useSession } from '../../lib/auth-client';
import { formatErrorMessage } from '../../lib/formatError';
import { sanitizeRedirect } from '../../lib/redirect';
import { performSignOut } from '../../lib/signOut';

function VerifyEmailInner() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { data: session, isPending, refetch } = useSession();
	const [isChecking, setIsChecking] = useState(false);
	const [isResending, setIsResending] = useState(false);
	const tokenProcessedRef = useRef(false);

	const tokenParam = searchParams.get('token');
	const callbackParam = sanitizeRedirect(searchParams.get('callbackURL'));

	useEffect(() => {
		if (!tokenParam || tokenProcessedRef.current) return;

		tokenProcessedRef.current = true;
		let cancelled = false;

		(async () => {
			try {
				const { error } = await authClient.verifyEmail({
					token: tokenParam,
					callbackURL: callbackParam,
				});

				if (cancelled) return;

				if (error) {
					toast.error(formatErrorMessage(error, 'Verification link is invalid or has expired.'));
					return;
				}

				await refetch();
				toast.success('Email verified successfully!');
				const targetUrl = callbackParam === '/verify-email' ? '/dashboard' : callbackParam;
				router.replace(targetUrl);
			} catch (err) {
				if (!cancelled) toast.error(formatErrorMessage(err, 'Could not verify your email.'));
			}
		})();

		return () => {
			cancelled = true;
		};
	}, [tokenParam, callbackParam, refetch, router]);

	useEffect(() => {
		if (isPending || !session) return;

		if (session.user?.emailVerified) {
			router.replace('/dashboard');
		}
	}, [isPending, session, router]);

	const handleCheckVerification = async () => {
		setIsChecking(true);

		try {
			const { data: refreshed } = await refetch();

			if (refreshed?.user?.emailVerified) {
				toast.success('Email verified successfully!');
				router.replace('/dashboard');
				return;
			}

			toast.error('Your email is not verified yet.');
		} catch (err) {
			toast.error(formatErrorMessage(err, 'Could not check verification status.'));
		} finally {
			setIsChecking(false);
		}
	};

	const handleResend = async () => {
		setIsResending(true);

		try {
			const { error } = await authClient.sendVerificationEmail({
				email: session?.user?.email,
				callbackURL: '/dashboard',
			});

			if (error) {
				toast.error(formatErrorMessage(error, "Couldn't resend verification email."));
				return;
			}

			toast.success('Verification email sent. Check your inbox.');
		} catch (err) {
			toast.error(formatErrorMessage(err, 'Could not resend verification email.'));
		} finally {
			setIsResending(false);
		}
	};

	const handleLogout = async () => {
		const { error } = await performSignOut();

		if (error) {
			toast.error(formatErrorMessage(error, "Couldn't sign out."));
			return;
		}

		toast.success('Signed out successfully.');
		router.replace('/login');
	};

	if (isPending || !session) {
		return <FullPageLoader />;
	}

	if (session.user.emailVerified) {
		return null;
	}

	return (
		<div className="flex min-h-screen items-center justify-center bg-background px-4">
			<div className="w-full max-w-md">
				<div className="mb-8 flex justify-center">
					<Logo size="lg" />
				</div>

				<div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
					<h1 className="text-2xl font-semibold text-primary">Verify your email</h1>

					<p className="mt-3 text-sm leading-6 text-secondary">We&apos;ve sent a verification link to</p>

					<p className="mt-1 break-all text-sm font-medium text-primary">{session.user.email}</p>

					<p className="mt-4 text-sm leading-6 text-secondary">Please verify your email address before accessing your dashboard and other features.</p>

					<button type="button" onClick={handleCheckVerification} disabled={isChecking} className="btn-primary mt-6 w-full">
						{isChecking ? 'Checking…' : "I've verified my email"}
					</button>

					<button type="button" onClick={handleResend} disabled={isResending} className="btn-secondary mt-3 w-full">
						{isResending ? 'Sending…' : 'Resend verification email'}
					</button>

					<button type="button" onClick={handleLogout} className="mt-3 w-full text-[11px] uppercase tracking-[0.18em] text-secondary transition-colors duration-500 hover:text-tertiary">
						Log out
					</button>
				</div>
			</div>
		</div>
	);
}

export default function VerifyEmailPage() {
	return (
		<Suspense fallback={<FullPageLoader />}>
			<VerifyEmailInner />
		</Suspense>
	);
}
