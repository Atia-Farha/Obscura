'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { GuestGuard } from '../../components/auth/GuestGuard';
import BackButton from '../../components/ui/BackButton';
import LazyCobeGlobe from '../../components/layouts/LazyCobeGlobe';
import Logo from '../../components/ui/Logo';
import PasswordInput from '../../components/ui/PasswordInput';
import PasswordRule from '../../components/ui/PasswordRule';
import { signUp } from '../../lib/auth-client';
import { fieldClass, labelClass } from '../../lib/fieldClasses';
import { formatErrorMessage } from '../../lib/formatError';
import { PASSWORD_RULES, evaluatePassword, getPasswordValidators } from '../../lib/passwordStrength';

const STRENGTH_BARS = [0, 1, 2, 3];

export default function SignUp() {
	const router = useRouter();

	const {
		register,
		handleSubmit,
		control,
		formState: { errors, isSubmitting },
	} = useForm();

	const password = useWatch({ control, name: 'password', defaultValue: '' });
	const { hasMinLength, hasNumber, hasUpperLower, hasSpecial, strengthBars, strengthLabel } = evaluatePassword(password);
	const validators = getPasswordValidators();

	async function onSignUp(data) {
		const { name, email, password: pwd } = data;

		const { error } = await signUp.email({
			name,
			email,
			password: pwd,
			callbackURL: '/dashboard',
		});

		if (error) {
			const errorMsg = error?.message || (typeof error?.error === 'string' ? error.error : '') || formatErrorMessage(error, "Couldn't create your account. Try again.");
			toast.error(errorMsg);

			if (error?.status === 400 || errorMsg.toLowerCase().includes('already exists') || errorMsg.toLowerCase().includes('in use')) {
				setError('email', { message: 'An account with this email already exists. Please log in.' });
			}
			return;
		}

		toast.success('Account created! Please verify your email.');

		router.push(`/verify-email?email=${encodeURIComponent(email)}`);
	}

	return (
		<GuestGuard>
			<div className="mx-auto w-full max-w-[1440px]">
				<div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
					<div className="hidden flex-col border-r border-quaternary/60 bg-background px-8 py-7 lg:flex">
						<Link href="/" className="inline-flex items-center">
							<Logo size="lg" />
						</Link>

						<div className="flex flex-1 items-center justify-center">
							<LazyCobeGlobe />
						</div>
					</div>

					<div className="flex min-h-screen flex-col bg-background">
						<div className="flex items-center justify-between px-5 pt-6 sm:px-8 sm:pt-7">
							<Link href="/" className="inline-flex items-center lg:hidden">
								<Logo size="lg" />
							</Link>

							<BackButton className="ml-auto" />
						</div>

						<div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 sm:py-12">
							<div className="w-full max-w-[400px]">
								<div className="mb-6">
									<h1 className="font-bricolage text-[26px] font-bold tracking-tight text-primary sm:text-[30px]">Sign up for Obscura</h1>

									<p className="mt-1.5 text-[13px] text-secondary sm:text-[14px]">Use your email and choose a strong password.</p>
								</div>

								<form className="space-y-4" onSubmit={handleSubmit(onSignUp)} noValidate>
									<div>
										<label htmlFor="name" className={labelClass}>
											Name
										</label>

										<input
											id="name"
											type="text"
											placeholder="Your name"
											autoComplete="name"
											maxLength={100}
											className={fieldClass(errors.name)}
											{...register('name', {
												required: 'Name is required.',
												minLength: { value: 2, message: 'Name must be at least 2 characters.' },
												maxLength: { value: 100, message: 'Name must be 100 characters or fewer.' },
											})}
										/>

										{errors.name && <p className="mt-1.5 text-[11px] text-red-400">{errors.name.message}</p>}
									</div>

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
													value: PASSWORD_RULES.minLength,
													message: `Password must be at least ${PASSWORD_RULES.minLength} characters.`,
												},
												validate: validators,
											})}
										/>

										{errors.password && <p className="mt-1.5 text-[11px] text-red-400">{errors.password.message}</p>}

										<div className="mt-2.5 space-y-2">
											<div className="flex items-center gap-1.5">
												{STRENGTH_BARS.map((item) => (
													<div key={item} className={`h-[3px] flex-1 rounded-full transition-colors duration-500 ${item < strengthBars ? 'bg-tertiary' : 'bg-quaternary/60'}`} />
												))}

												<span className="w-10 shrink-0 text-right text-[10px] font-medium text-secondary">{password ? strengthLabel : ''}</span>
											</div>

											<div className="space-y-1">
												<PasswordRule valid={hasMinLength}>At least {PASSWORD_RULES.minLength} characters</PasswordRule>
												<PasswordRule valid={hasNumber}>One number</PasswordRule>
												<PasswordRule valid={hasUpperLower}>Upper &amp; lower case letters</PasswordRule>
												<PasswordRule valid={hasSpecial}>One special character</PasswordRule>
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

									<button type="submit" disabled={isSubmitting} className="btn-primary mt-2 w-full">
										{isSubmitting ? 'Creating…' : 'Sign up'}
									</button>

									<p className="pt-1 text-center text-[12px] text-secondary">
										Already have an account?{' '}
										<Link href="/login" className="font-medium text-primary underline underline-offset-2 transition-colors duration-500 hover:text-tertiary">
											Sign in
										</Link>
									</p>
								</form>
							</div>
						</div>
					</div>
				</div>
			</div>
		</GuestGuard>
	);
}
