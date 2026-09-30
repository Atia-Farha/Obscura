'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { X } from 'lucide-react';
import Link from 'next/link';
import CobeGlobe from '../../components/layouts/CobeGlobe';
import Logo from '../../components/ui/Logo';
import PasswordInput from '../../components/ui/PasswordInput';
import { fieldClass, labelClass } from '../../lib/fieldClasses';

export default function SignIn() {
	const [showForgotModal, setShowForgotModal] = useState(false);

	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm();

	const {
		register: registerForgot,
		handleSubmit: handleSubmitForgot,
		formState: { errors: forgotErrors },
		reset: resetForgot,
	} = useForm();

	const onSignIn = () => {
		// TODO: hook up to auth provider
	};

	const onForgotPassword = () => {
		// TODO: hook up to password reset API
		resetForgot();
		setShowForgotModal(false);
	};

	return (
		<>
			<div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
				<div className="hidden flex-col border-r border-quaternary/60 bg-background px-8 py-7 lg:flex">
					<Logo />
					<div className="flex flex-1 items-center justify-center">
						<CobeGlobe />
					</div>
				</div>

				<div className="flex min-h-screen flex-col bg-background">
					<div className="flex items-center px-5 pt-6 lg:hidden">
						<Logo />
					</div>

					<div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 sm:py-12">
						<div className="w-full max-w-[400px]">
							<div className="mb-7">
								<h1 className="font-bricolage text-[26px] font-bold tracking-tight text-primary sm:text-[30px]">Welcome back</h1>
								<p className="mt-1.5 text-[13px] text-secondary sm:text-[14px]">Sign in to your account to continue.</p>
							</div>

							<form className="space-y-4" onSubmit={handleSubmit(onSignIn)} noValidate>
								<div>
									<label htmlFor="email" className={labelClass}>
										Email
									</label>
									<input
										id="email"
										type="email"
										placeholder="name@example.com"
										autoComplete="email"
										className={fieldClass(errors.email)}
										{...register('email', {
											required: 'Email is required.',
											pattern: {
												value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
												message: 'Enter a valid email address.',
											},
										})}
									/>
									{errors.email && <p className="mt-1.5 text-[11px] text-red-400">{errors.email.message}</p>}
								</div>

								<div>
									<div className="mb-2 flex items-center justify-between">
										<label htmlFor="password" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
											Password
										</label>
										<button type="button" onClick={() => setShowForgotModal(true)} className="text-[11px] text-secondary underline underline-offset-2 transition hover:text-primary sm:text-[12px]">
											Forgot password?
										</button>
									</div>
									<PasswordInput id="password" placeholder="Enter your password" autoComplete="current-password" hasError={errors.password} registration={register('password', { required: 'Password is required.' })} />
									{errors.password && <p className="mt-1.5 text-[11px] text-red-400">{errors.password.message}</p>}
								</div>

								<button type="submit" className="mt-2 h-10 w-full rounded-lg bg-tertiary text-[13px] font-semibold text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-200 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98]">
									Sign in
								</button>

								<p className="pt-1 text-center text-[12px] text-secondary">
									Don&apos;t have an account?{' '}
									<Link href="/signup" className="font-medium text-primary underline underline-offset-2">
										Sign up
									</Link>
								</p>
							</form>
						</div>
					</div>
				</div>
			</div>

			{showForgotModal && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && setShowForgotModal(false)}>
					<div className="relative w-full max-w-[400px] rounded-2xl border border-quaternary/80 bg-background p-6 shadow-xl">
						<button type="button" onClick={() => setShowForgotModal(false)} aria-label="Close" className="absolute right-4 top-4 text-secondary transition hover:text-primary">
							<X size={17} />
						</button>

						<div className="mb-5 pr-6">
							<h2 className="font-bricolage text-[20px] font-bold text-primary sm:text-[22px]">Forgot password?</h2>
							<p className="mt-1 text-[12px] text-secondary sm:text-[13px]">Enter your email and we&apos;ll send you a reset link.</p>
						</div>

						<form onSubmit={handleSubmitForgot(onForgotPassword)} noValidate>
							<div>
								<label htmlFor="forgotEmail" className={labelClass}>
									Email
								</label>
								<input
									id="forgotEmail"
									type="email"
									placeholder="name@example.com"
									autoComplete="email"
									className={fieldClass(forgotErrors.forgotEmail)}
									{...registerForgot('forgotEmail', {
										required: 'Email is required.',
										pattern: {
											value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
											message: 'Enter a valid email address.',
										},
									})}
								/>
								{forgotErrors.forgotEmail && <p className="mt-1.5 text-[11px] text-red-400">{forgotErrors.forgotEmail.message}</p>}
							</div>

							<button type="submit" className="mt-4 h-10 w-full rounded-lg bg-tertiary text-[13px] font-semibold text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-200 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98]">
								Send reset link
							</button>
						</form>
					</div>
				</div>
			)}
		</>
	);
}
