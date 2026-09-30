'use client';

import { Eye, EyeOff, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { GuestGuard } from '../../components/auth/GuestGuard';
import CobeGlobe from '../../components/layouts/CobeGlobe';
import { authClient, signIn } from '../../lib/auth-client';

const inputClass =
'h-10 w-full rounded-lg border border-quaternary/80 bg-[#1a182a] px-3.5 text-[13px] text-primary outline-none placeholder:text-secondary/40 transition focus:border-secondary/60 focus:ring-2 focus:ring-secondary/20';

const labelClass =
'mb-1.5 block text-[12px] font-semibold text-primary sm:text-[13px]';

export default function SignIn() {
const router = useRouter();


const [showPassword, setShowPassword] = useState(false);
const [showForgotModal, setShowForgotModal] = useState(false);

const [email, setEmail] = useState('');
const [password, setPassword] = useState('');
const [isSubmitting, setIsSubmitting] = useState(false);
const [formError, setFormError] = useState('');

const [forgotEmail, setForgotEmail] = useState('');
const [forgotSubmitting, setForgotSubmitting] = useState(false);
const [forgotSent, setForgotSent] = useState(false);

async function handleSubmit(e) {
	e.preventDefault();

	setFormError('');
	setIsSubmitting(true);

	const { error } = await signIn.email({
		email,
		password,
	});

	setIsSubmitting(false);

	if (error) {
		setFormError(error.message ?? 'Incorrect email or password.');
		return;
	}

	const redirectTo =
		new URLSearchParams(window.location.search).get('redirectTo') ||
		'/dashboard';

	router.push(redirectTo);
}

async function handleForgotSubmit() {
	if (!forgotEmail) return;

	setForgotSubmitting(true);

	const { error } = await authClient.requestPasswordReset({
		email: forgotEmail,
		redirectTo: '/reset-password',
	});

	setForgotSubmitting(false);

	if (error && error.status === undefined) {
		toast.error('Something went wrong. Try again.');
		return;
	}

	setForgotSent(true);
}

return (
	<GuestGuard>
		<div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
			{/* LEFT: branding + globe */}
			<div className="hidden flex-col border-r border-quaternary/60 bg-background px-8 py-7 lg:flex">
				<Logo />

				<div className="flex flex-1 items-center justify-center">
					<CobeGlobe />
				</div>
			</div>

			{/* RIGHT: sign-in form */}
			<div className="flex min-h-screen flex-col bg-background">
				{/* Mobile logo */}
				<div className="flex items-center px-5 pt-6 lg:hidden">
					<Logo />
				</div>

				<div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 sm:py-12">
					<div className="w-full max-w-[400px]">
						<div className="mb-7">
							<h1 className="text-[26px] font-bold tracking-tight text-primary sm:text-[30px]">
								Welcome back
							</h1>

							<p className="mt-1.5 text-[13px] text-secondary sm:text-[14px]">
								Sign in to your account to continue.
							</p>
						</div>

						<form
							className="space-y-4"
							onSubmit={handleSubmit}
							noValidate
						>
							{/* Email */}
							<div>
								<label htmlFor="email" className={labelClass}>
									Email
								</label>

								<input
									id="email"
									type="email"
									required
									value={email}
									onChange={(e) => setEmail(e.target.value)}
									placeholder="name@example.com"
									autoComplete="email"
									className={inputClass}
								/>
							</div>

							{/* Password */}
							<div>
								<div className="mb-1.5 flex items-center justify-between">
									<label
										htmlFor="password"
										className={labelClass.replace('mb-1.5 ', '')}
									>
										Password
									</label>

									<button
										type="button"
										onClick={() => setShowForgotModal(true)}
										className="text-[11px] text-secondary underline underline-offset-2 transition hover:text-primary sm:text-[12px]"
									>
										Forgot password?
									</button>
								</div>

								<div className="relative">
									<input
										id="password"
										type={showPassword ? 'text' : 'password'}
										required
										value={password}
										onChange={(e) =>
											setPassword(e.target.value)
										}
										placeholder="Enter your password"
										autoComplete="current-password"
										className={`${inputClass} pr-10`}
									/>

									<button
										type="button"
										onClick={() =>
											setShowPassword((v) => !v)
										}
										aria-label={
											showPassword
												? 'Hide password'
												: 'Show password'
										}
										className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary transition hover:text-primary"
									>
										{showPassword ? (
											<EyeOff size={16} />
										) : (
											<Eye size={16} />
										)}
									</button>
								</div>
							</div>

							{formError && (
								<p className="text-[12px] text-red-400">
									{formError}
								</p>
							)}

							{/* Submit */}
							<button
								type="submit"
								disabled={isSubmitting}
								className="mt-2 h-10 w-full rounded-lg bg-tertiary text-[13px] font-semibold text-background transition hover:bg-tertiary/85 active:scale-[0.99] disabled:opacity-50"
							>
								{isSubmitting ? 'Signing in…' : 'Sign in'}
							</button>

							{/* Create account */}
							<p className="pt-1 text-center text-[12px] text-secondary">
								Don&apos;t have an account?{' '}
								<Link
									href="/signup"
									className="font-medium text-primary underline underline-offset-2"
								>
									Create account
								</Link>
							</p>
						</form>
					</div>
				</div>
			</div>
		</div>

		{/* Forgot password modal */}
		{showForgotModal && (
			<div
				className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
				onClick={(e) => {
					if (e.target === e.currentTarget) {
						setShowForgotModal(false);
					}
				}}
			>
				<div className="relative w-full max-w-[400px] rounded-2xl border border-quaternary/80 bg-background p-6 shadow-xl">
					<button
						type="button"
						onClick={() => {
							setShowForgotModal(false);
							setForgotSent(false);
							setForgotEmail('');
						}}
						aria-label="Close"
						className="absolute right-4 top-4 text-secondary transition hover:text-primary"
					>
						<X size={17} />
					</button>

					<div className="mb-5 pr-6">
						<h2 className="text-[20px] font-bold text-primary sm:text-[22px]">
							Forgot password?
						</h2>

						<p className="mt-1 text-[12px] text-secondary sm:text-[13px]">
							Enter your email and we&apos;ll send you a reset link.
						</p>
					</div>

					{forgotSent ? (
						<p className="text-[12px] text-secondary sm:text-[13px]">
							If an account exists for that email, a reset link is on
							its way.
						</p>
					) : (
						<>
							<div>
								<label
									htmlFor="forgotEmail"
									className={labelClass}
								>
									Email
								</label>

								<input
									id="forgotEmail"
									type="email"
									required
									value={forgotEmail}
									onChange={(e) =>
										setForgotEmail(e.target.value)
									}
									placeholder="name@example.com"
									autoComplete="email"
									className={inputClass}
								/>
							</div>

							<button
								type="button"
								onClick={handleForgotSubmit}
								disabled={forgotSubmitting}
								className="mt-4 h-10 w-full rounded-lg bg-tertiary text-[13px] font-semibold text-background transition hover:bg-tertiary/85 active:scale-[0.99] disabled:opacity-50"
							>
								{forgotSubmitting
									? 'Sending…'
									: 'Send reset link'}
							</button>
						</>
					)}
				</div>
			</div>
		)}
	</GuestGuard>
);


}

function Logo() {
return ( <div className="flex items-center gap-2"> <div className="flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-tertiary"> <div className="h-1.5 w-1.5 rounded-full bg-tertiary shadow-[0_0_6px_rgba(242,174,112,0.8)]" /> </div>


		<span className="font-bricolage text-[15px] font-semibold tracking-[0.14em] text-primary">
			OBSCURA
		</span>
	</div>
);

}
