'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';

import FullPageLoader from '../../components/ui/FullPageLoader';
import Logo from '../../components/ui/Logo';
import { authClient, useSession } from '../../lib/auth-client';
import { formatErrorMessage } from '../../lib/formatError';
import { performSignOut } from '../../lib/signOut';

function VerifyEmailInner() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { data: session, isPending, refetch } = useSession();
	const [isChecking, setIsChecking] = useState(false);
	const [isResending, setIsResending] = useState(false);

	const tokenParam = searchParams.get('token');
	const emailParam = searchParams.get('email');
	const displayEmail = emailParam || session?.user?.email;

	// When user arrives via email verification link with ?token=...
	useEffect(() => {
		if (!tokenParam) return;

		// Immediately forward through the server endpoint so it verifies and 302 redirects straight to /login
		const targetUrl = `/api/auth/verify-email?token=${encodeURIComponent(tokenParam)}&callbackURL=${encodeURIComponent('/login?verified=true')}`;
		window.location.replace(targetUrl);
	}, [tokenParam]);

	// Auto-redirect if already verified and session exists
	useEffect(() => {
		if (isPending || !session || tokenParam) return;

		if (session.user?.emailVerified) {
			router.replace('/dashboard');
		}
	}, [isPending, session, tokenParam, router]);

	// If accessed without token, email, or session, redirect to login
	useEffect(() => {
		if (!tokenParam && !displayEmail && !isPending && !session) {
			router.replace('/login');
		}
	}, [tokenParam, displayEmail, isPending, session, router]);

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
		if (!displayEmail) {
			toast.error('No email address provided to resend.');
			return;
		}

		setIsResending(true);

		try {
			const { error } = await authClient.sendVerificationEmail({
				email: displayEmail,
				callbackURL: '/login?verified=true',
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

	// 1. Verifying State (when clicking link from email with ?token=...)
	if (tokenParam) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background px-4">
				<div className="w-full max-w-md">
					<div className="mb-8 flex justify-center">
						<Logo size="lg" />
					</div>
					<div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
						<div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-tertiary/40 bg-tertiary/10 text-tertiary">
							<span className="text-xl">⏳</span>
						</div>
						<h1 className="font-bricolage text-2xl font-semibold text-primary">Verifying your email…</h1>
						<p className="mt-3 text-sm leading-6 text-secondary">
							Confirming your account and redirecting you to login…
						</p>
					</div>
				</div>
			</div>
		);
	}

	// 2. Pending Initial Session Check
	if (!displayEmail && (isPending || !session)) {
		return <FullPageLoader />;
	}

	if (session?.user?.emailVerified) {
		return null;
	}

	const isGmail = displayEmail?.toLowerCase().endsWith('@gmail.com');

	// 3. Waiting for Verification Screen (shown after signup)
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
