'use client';

import Link from 'next/link';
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

	const emailParam = searchParams.get('email');
	const displayEmail = emailParam || session?.user?.email;

	const handleResend = async () => {
		if (!displayEmail) {
			toast.error('No email address provided to resend.');
			return;
		}

		setIsResending(true);

		try {
			const { error } = await authClient.sendVerificationEmail({
				email: displayEmail,
				callbackURL: '/dashboard',
			});

			if (error) {
				toast.error(formatErrorMessage(error, "Couldn't resend verification email."));
				return;
			}

			toast.success('Verification email sent! Please check your inbox.');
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

	if (!displayEmail && (isPending || !session)) {
		return <FullPageLoader />;
	}

	if (session?.user?.emailVerified) {
		return null;
	}

	const isGmail = displayEmail?.toLowerCase().endsWith('@gmail.com');

	return (
		<div className="flex min-h-screen items-center justify-center bg-background px-4">
			<div className="w-full max-w-md">
				<div className="mb-8 flex justify-center">
					<Logo size="lg" />
				</div>

				<div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
					<div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-tertiary/40 bg-tertiary/10 text-tertiary">
						<span className="text-xl">✉️</span>
					</div>

					<h1 className="font-bricolage text-2xl font-semibold text-primary">Verify your email</h1>

					<p className="mt-3 text-sm leading-6 text-secondary">We&apos;ve sent a verification link to</p>

					<p className="mt-1 break-all text-sm font-semibold text-primary">{displayEmail}</p>

					<div className="mt-5 rounded-xl border border-quaternary/50 bg-quaternary/20 p-3.5 text-left text-[12px] leading-relaxed text-secondary">
						<p className="font-medium text-primary">💡 Can&apos;t find the email?</p>
						<p className="mt-1 text-secondary/80">
							It may take 1–2 minutes to arrive. Please check your <strong>Spam or Junk</strong> folder as well.
						</p>
					</div>

					{isGmail && (
						<a
							href="https://mail.google.com"
							target="_blank"
							rel="noreferrer"
							className="btn-primary mt-6 flex w-full items-center justify-center gap-2"
						>
							Open Gmail
						</a>
					)}

					<button
						type="button"
						onClick={handleCheckVerification}
						disabled={isChecking}
						className={`${isGmail ? 'btn-secondary' : 'btn-primary'} mt-3 w-full`}
					>
						{isChecking ? 'Checking…' : "I've verified my email"}
					</button>

					<button
						type="button"
						onClick={handleResend}
						disabled={isResending}
						className="btn-secondary mt-3 w-full"
					>
						{isResending ? 'Sending…' : 'Resend verification email'}
					</button>

					<div className="mt-5 flex items-center justify-center gap-4 text-[12px] text-secondary">
						<Link href="/login" className="transition-colors hover:text-primary">
							Back to Login
						</Link>
						{session && (
							<>
								<span>·</span>
								<button type="button" onClick={handleLogout} className="transition-colors hover:text-red-400">
									Log out
								</button>
							</>
						)}
					</div>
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
