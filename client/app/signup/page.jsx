'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { GuestGuard } from '../../components/auth/GuestGuard';
import CobeGlobe from '../../components/layouts/CobeGlobe';
import Logo from '../../components/ui/Logo';
import PasswordInput from '../../components/ui/PasswordInput';
import PasswordRule from '../../components/ui/PasswordRule';
import { signUp } from '../../lib/auth-client';
import { fieldClass, labelClass } from '../../lib/fieldClasses';

const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Strong'];

export default function SignUp() {
	const router = useRouter();

	const {
		register,
		handleSubmit,
		control,
		formState: { errors, isSubmitting },
	} = useForm();

	const password = useWatch({ control, name: 'password', defaultValue: '' });

	const hasMinLength = password.length >= 8;
	const hasNumber = /\d/.test(password);
	const hasUpperLower = /[a-z]/.test(password) && /[A-Z]/.test(password);

	const strength = [hasMinLength, hasNumber, hasUpperLower].filter(Boolean).length;

	const strengthBars = Math.min(strength, 4);
	const strengthLabelIndex = Math.min(strength, STRENGTH_LABELS.length - 1);

	async function onSignUp(data) {
		const { name, email, password } = data;

		const { error } = await signUp.email({
			name,
			email,
			password,
		});

		if (error) {
			toast.error(error.message ?? "Couldn't create your account. Try again.");
			return;
		}

		toast.success('Account created. Check your email to verify it.');

		router.push('/login');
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

				{/* RIGHT: sign-up form */}
				<div className="flex min-h-screen flex-col bg-background">
					{/* Mobile logo */}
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
								{/* Name */}
								<div>
									<label htmlFor="name" className={labelClass}>
										Name
									</label>

									<input
										id="name"
										type="text"
										placeholder="Your name"
										autoComplete="name"
										className={fieldClass(errors.name)}
										{...register('name', {
											required: 'Name is required.',
										})}
									/>

									{errors.name && <p className="mt-1.5 text-[11px] text-red-400">{errors.name.message}</p>}
								</div>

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

								{/* Password */}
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
												hasNumber: (value) => /\d/.test(value) || 'Must include at least one number.',
												hasUpperLower: (value) => (/[a-z]/.test(value) && /[A-Z]/.test(value)) || 'Must include upper and lower case letters.',
											},
										})}
									/>

									{errors.password && <p className="mt-1.5 text-[11px] text-red-400">{errors.password.message}</p>}

									{/* Strength */}
									<div className="mt-2.5 space-y-2">
										<div className="flex items-center gap-1.5">
											{Array.from({ length: 4 }).map((_, i) => (
												<div key={i} className={`h-[3px] flex-1 rounded-full transition-colors duration-300 ${i < strengthBars ? 'bg-tertiary' : 'bg-quaternary/60'}`} />
											))}

											<span className="w-10 shrink-0 text-right text-[10px] font-medium text-secondary">{password ? STRENGTH_LABELS[strengthLabelIndex] : ''}</span>
										</div>

										<div className="space-y-1">
											<PasswordRule valid={hasMinLength}>At least 8 characters</PasswordRule>

											<PasswordRule valid={hasNumber}>One number</PasswordRule>

											<PasswordRule valid={hasUpperLower}>Upper &amp; lower case letters</PasswordRule>
										</div>
									</div>
								</div>

								{/* Confirm password */}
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

								{/* Submit */}
								<button type="submit" disabled={isSubmitting} className="btn-primary mt-2 w-full">
									{isSubmitting ? 'Creating…' : 'Sign up'}
								</button>

								{/* Login */}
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
		</GuestGuard>
	);
}
