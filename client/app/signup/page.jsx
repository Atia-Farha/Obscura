'use client';

import { useForm } from 'react-hook-form';
import Link from 'next/link';
import CobeGlobe from '../../components/layouts/CobeGlobe';
import Logo from '../../components/ui/Logo';
import PasswordInput from '../../components/ui/PasswordInput';
import { fieldClass, labelClass } from '../../lib/fieldClasses';

const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Strong'];

export default function SignUp() {
	const {
		register,
		handleSubmit,
		watch,
		formState: { errors },
	} = useForm();

	const password = watch('password', '');

	const hasMinLength = password.length >= 8;
	const hasNumber = /\d/.test(password);
	const hasUpperLower = /[a-z]/.test(password) && /[A-Z]/.test(password);
	const strength = [hasMinLength, hasNumber, hasUpperLower].filter(Boolean).length;
	const strengthBars = strength === 3 ? 4 : strength;

	const onSignUp = () => {
		// TODO: hook up to auth provider
	};

	return (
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
						<div className="mb-6">
							<h1 className="font-bricolage text-[26px] font-bold tracking-tight text-primary sm:text-[30px]">Sign up for Obscura</h1>
							<p className="mt-1.5 text-[13px] text-secondary sm:text-[14px]">Use your email and choose a strong password.</p>
						</div>

						<form className="space-y-4" onSubmit={handleSubmit(onSignUp)} noValidate>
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
								<label htmlFor="password" className={labelClass}>
									Password
								</label>
								<PasswordInput
									id="password"
									placeholder="Create a password"
									autoComplete="new-password"
									hasError={errors.password}
									registration={register('password', {
										required: 'Password is required.',
										minLength: {
											value: 8,
											message: 'Password must be at least 8 characters.',
										},
										validate: {
											hasNumber: (v) => /\d/.test(v) || 'Must include at least one number.',
											hasUpperLower: (v) => (/[a-z]/.test(v) && /[A-Z]/.test(v)) || 'Must include upper and lower case letters.',
										},
									})}
								/>
								{errors.password && <p className="mt-1.5 text-[11px] text-red-400">{errors.password.message}</p>}

								<div className="mt-2.5 space-y-2">
									<div className="flex items-center gap-1.5">
										{Array.from({ length: 4 }).map((_, i) => (
											<div key={i} className={`h-[3px] flex-1 rounded-full transition-colors duration-300 ${i < strengthBars ? 'bg-tertiary' : 'bg-quaternary/60'}`} />
										))}
										<span className="w-10 shrink-0 text-right text-[10px] font-medium text-secondary">{password ? STRENGTH_LABELS[strength] : ''}</span>
									</div>

									<div className="space-y-1">
										<PasswordRequirement valid={hasMinLength}>At least 8 characters</PasswordRequirement>
										<PasswordRequirement valid={hasNumber}>One number</PasswordRequirement>
										<PasswordRequirement valid={hasUpperLower}>Upper &amp; lower case letters</PasswordRequirement>
									</div>
								</div>
							</div>

							<div>
								<label htmlFor="confirmPassword" className={labelClass}>
									Confirm password
								</label>
								<PasswordInput
									id="confirmPassword"
									placeholder="Re-enter your password"
									autoComplete="new-password"
									hasError={errors.confirmPassword}
									registration={register('confirmPassword', {
										required: 'Please confirm your password.',
										validate: (value) => value === password || 'Passwords do not match.',
									})}
								/>
								{errors.confirmPassword && <p className="mt-1.5 text-[11px] text-red-400">{errors.confirmPassword.message}</p>}
							</div>

							<button type="submit" className="mt-2 h-10 w-full rounded-lg bg-tertiary text-[13px] font-semibold text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-200 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98]">
								Sign up
							</button>

							<p className="pt-1 text-center text-[12px] text-secondary">
								Already have an account?{' '}
								<Link href="/login" className="font-medium text-primary underline underline-offset-2">
									Sign in
								</Link>
							</p>
						</form>
					</div>
				</div>
			</div>
		</div>
	);
}

function PasswordRequirement({ children, valid }) {
	return (
		<div className="flex items-center gap-2 text-[11px] text-secondary sm:text-[12px]">
			<span className={`h-2.5 w-2.5 shrink-0 rounded-full border transition-colors duration-200 ${valid ? 'border-tertiary bg-tertiary' : 'border-secondary/40 bg-transparent'}`} />
			<span className={valid ? 'text-primary' : ''}>{children}</span>
		</div>
	);
}
