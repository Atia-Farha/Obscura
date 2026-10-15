'use client';

import { ArrowLeft, ExternalLink, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';

import AuthShell from '../../components/layouts/AuthShell';
import FullPageLoader from '../../components/ui/FullPageLoader';
import { authClient, useSession } from '../../lib/auth-client';
import { formatErrorMessage } from '../../lib/formatError';

function VerifyEmailInner() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { data: session, isPending } = useSession();

	const tokenParam = searchParams.get('token');
	const emailParam = searchParams.get('email');
	const displayEmail = emailParam || session?.user?.email;

	const [isResending, setIsResending] = useState(false);

	useEffect(() => {
		if (!tokenParam) return;
		const callbackURL = `${window.location.origin}/login?verified=true`;
		const targetUrl = `/api/auth/verify-email?token=${encodeURIComponent(tokenParam)}&callbackURL=${encodeURIComponent(callbackURL)}`;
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

	async function handleResend() {
		if (isResending) return;
		if (!displayEmail) {
			toast.error('No email address found to resend verification.');
			return;
		}
		setIsResending(true);

		try {
			const callbackURL = `${window.location.origin}/login?verified=true`;
			const { error } = await authClient.sendVerificationEmail({
				email: displayEmail,
				callbackURL,
			});
			if (error) throw error;
			toast.success('Verification link resent. Please check your inbox.');
		} catch (err) {
			toast.error(formatErrorMessage(err, 'Could not resend verification email.'));
		} finally {
			setIsResending(false);
		}
	}

	if (tokenParam) {
		return (
			<AuthShell>
				<div className="flex flex-col items-center justify-center space-y-3">
					<div className="h-6 w-6 animate-spin rounded-full border-2 border-tertiary border-t-transparent" />
					<p className="text-[14px] text-secondary">Verifying your email…</p>
				</div>
			</AuthShell>
		);
	}

	if (!displayEmail && (isPending || !session)) {
		return <FullPageLoader />;
	}

	const isGmail = displayEmail?.toLowerCase().endsWith('@gmail.com');
	const isOutlook = displayEmail?.toLowerCase().endsWith('@outlook.com') || displayEmail?.toLowerCase().endsWith('@hotmail.com');
	const inboxUrl = isGmail ? 'https://mail.google.com' : isOutlook ? 'https://outlook.live.com' : null;
	const inboxLabel = isGmail ? 'Open Gmail' : isOutlook ? 'Open Outlook' : 'Open Email App';

	return (
		<AuthShell>
			{/* Sleek Envelope Icon with ambient glow */}
			<div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-tertiary/20 bg-tertiary/[0.08] text-tertiary shadow-[0_0_25px_rgba(20,184,166,0.15)]">
				<Mail size={24} strokeWidth={2.2} />
			</div>

			<h1 className="text-[22px] font-semibold tracking-tight text-primary font-bricolage">Check your inbox</h1>

			<p className="mt-2 text-[13px] leading-relaxed text-secondary">
				We sent a verification link to <br />
				<span className="font-medium text-primary">{displayEmail || 'your email'}</span>.
			</p>

			<div className="mt-7 space-y-3">
				{inboxUrl ? (
					<a
						href={inboxUrl}
						target="_blank"
						rel="noopener noreferrer"
						className="btn-primary flex w-full items-center justify-center gap-2"
					>
						{inboxLabel}
						<ExternalLink size={14} />
					</a>
				) : (
					<a
						href="mailto:"
						className="btn-primary flex w-full items-center justify-center gap-2"
					>
						Open Email App
						<ExternalLink size={14} />
					</a>
				)}
			</div>

			<p className="mt-6 text-[12.5px] text-secondary">
				Didn’t receive the email?{' '}
				<button
					type="button"
					onClick={handleResend}
					disabled={isResending}
					className="font-medium text-tertiary hover:underline disabled:opacity-50"
				>
					{isResending ? 'Sending…' : 'Click to resend'}
				</button>
			</p>

			<div className="mt-6 border-t border-quaternary/40 pt-4">
				<Link
					href="/login"
					className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-secondary hover:text-primary transition-colors"
				>
					<ArrowLeft size={13} />
					Back to log in
				</Link>
			</div>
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
