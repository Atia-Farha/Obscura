'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { GuestGuard } from '../../components/auth/GuestGuard';
import BackButton from '../../components/ui/BackButton';
import LazyCobeGlobe from '../../components/layouts/LazyCobeGlobe';
import FullPageLoader from '../../components/ui/FullPageLoader';
import Logo from '../../components/ui/Logo';
import Modal from '../../components/ui/Modal';
import PasswordInput from '../../components/ui/PasswordInput';
import { authClient, signIn } from '../../lib/auth-client';
import { fieldClass, labelClass } from '../../lib/fieldClasses';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SignInForm() {
	const router = useRouter();
	const searchParams = useSearchParams();

	const [showForgotModal, setShowForgotModal] = useState(false);

	const {
		register,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting },
	} = useForm({ defaultValues: { email: '', password: '' } });

	const {
		register: registerForgot,
		handleSubmit: handleForgotSubmit,
		reset: resetForgot,
		formState: { errors: forgotErrors, isSubmitting: isForgotSubmitting },
	} = useForm({ defaultValues: { forgotEmail: '' } });

	const [forgotSent, setForgotSent] = useState(false);

	function closeForgotModal() {
		setShowForgotModal(false);
		setForgotSent(false);
		resetForgot({ forgotEmail: '' });
	}

	async function onSignIn(data) {
		const { error } = await signIn.email({
			email: data.email,
			password: data.password,
		});

		if (error) {
			setError('root', { message: error.message ?? 'Incorrect email or password.' });
			return;
		}

		const redirectTo = searchParams.get('redirectTo') || '/dashboard';

		router.replace(redirectTo);
	}

	async function onForgotSubmit(data) {
		const { error } = await authClient.requestPasswordReset({
			email: data.forgotEmail,
			redirectTo: '/reset-password',
		});

		if (error) {
			toast.error(error.message ?? 'Something went wrong. Try again.');
			return;
		}

		setForgotSent(true);
	}

	return (
		<>
			<div className="flex min-h-screen flex-col bg-background">
				{/* Top bar: logo on mobile only, back button right-aligned on all sizes */}
				<div className="flex items-center justify-between px-5 pt-6 sm:px-8 sm:pt-7">
					<div className="lg:hidden">
						<Logo size="lg" />
					</div>

					<BackButton className="ml-auto" />
				</div>

				<div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 sm:py-12">
					<div className="w-full max-w-[400px]">
						<div className="mb-7">
							<h1 className="font-bricolage text-[26px] font-bold tracking-tight text-primary sm:text-[30px]">Welcome back</h1>

							<p className="mt-1.5 text-[13px] text-secondary sm:text-[14px]">Sign in to your account to continue.</p>
						</div>

						<form className="space-y-4" onSubmit={handleSubmit(onSignIn)} noValidate>
							{/* Email */}
							<div>
								<label htmlFor="email" className={labelClass}>
									Email
								</label>

								<input
									id="email"
									type="email"
									placeholder="name@example.com"
									autoComplete="email"
									className={fieldClass(!!errors.email)}
									{...register('email', {
										required: 'Email is required.',
										pattern: {
											value: EMAIL_PATTERN,
											message: 'Enter a valid email address.',
										},
									})}
								/>

								{errors.email && <p className="mt-1.5 text-[11px] text-red-400">{errors.email.message}</p>}
							</div>

							{/* Password */}
							<div>
								<div className="mb-2 flex items-center justify-between">
									<label htmlFor="password" className={labelClass}>
										Password
									</label>

									<button type="button" onClick={() => setShowForgotModal(true)} className="text-[11px] text-secondary underline underline-offset-2 transition duration-500 hover:text-tertiary sm:text-[12px]">
										Forgot password?
									</button>
								</div>

								<div className="relative">
									<PasswordInput
										id="password"
										placeholder="Enter your password"
										autoComplete="current-password"
										hasError={!!errors.password}
										registration={register('password', {
											required: 'Password is required.',
										})}
									/>
								</div>

								{errors.password && <p className="mt-1.5 text-[11px] text-red-400">{errors.password.message}</p>}
							</div>

							{/* Better Auth error */}
							{errors.root && <p className="text-[12px] text-red-400">{errors.root.message}</p>}

							{/* Submit */}
							<button type="submit" disabled={isSubmitting} className="btn-primary mt-2 w-full">
								{isSubmitting ? 'Signing in…' : 'Sign in'}
							</button>

							{/* Create account */}
							<p className="pt-1 text-center text-[12px] text-secondary">
								Don&apos;t have an account?{' '}
								<Link href="/signup" className="font-medium text-primary underline underline-offset-2 transition-colors duration-500 hover:text-tertiary">
									Sign up
								</Link>
							</p>
						</form>
					</div>
				</div>
			</div>

			{/* Forgot password modal */}
			<Modal open={showForgotModal} onClose={closeForgotModal} title="Forgot password?" description="Enter your email and we'll send you a reset link.">
				{forgotSent ? (
					<p className="text-[12px] text-secondary sm:text-[13px]">If an account exists for that email, a reset link is on its way.</p>
				) : (
					<form onSubmit={handleForgotSubmit(onForgotSubmit)} noValidate>
						<div>
							<label htmlFor="forgotEmail" className={labelClass}>
								Email
							</label>

							<input
								id="forgotEmail"
								type="email"
								placeholder="name@example.com"
								autoComplete="email"
								className={fieldClass(!!forgotErrors.forgotEmail)}
								{...registerForgot('forgotEmail', {
									required: 'Email is required.',
									pattern: {
										value: EMAIL_PATTERN,
										message: 'Enter a valid email address.',
									},
								})}
							/>

							{forgotErrors.forgotEmail && <p className="mt-1.5 text-[11px] text-red-400">{forgotErrors.forgotEmail.message}</p>}
						</div>

						<button type="submit" disabled={isForgotSubmitting} className="btn-primary mt-4 w-full">
							{isForgotSubmitting ? 'Sending…' : 'Send reset link'}
						</button>
					</form>
				)}
			</Modal>
		</>
	);
}

export default function SignIn() {
	return (
		<GuestGuard>
			<div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
				{/* LEFT: branding + globe */}
				<div className="hidden flex-col border-r border-quaternary/60 bg-background px-8 py-7 lg:flex">
					<Logo size="lg" />

					<div className="flex flex-1 items-center justify-center">
						<LazyCobeGlobe />
					</div>
				</div>

				{/* RIGHT: sign-in form (wrapped in Suspense because useSearchParams forces dynamic rendering) */}
				<Suspense fallback={<FullPageLoader />}>
					<SignInForm />
				</Suspense>
			</div>
		</GuestGuard>
	);
}
