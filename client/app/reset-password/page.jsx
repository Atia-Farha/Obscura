'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import FullPageLoader from '../../components/ui/FullPageLoader';
import PasswordInput from '../../components/ui/PasswordInput';
import PasswordRule from '../../components/ui/PasswordRule';
import { resetPassword } from '../../lib/auth-client';
import { formatErrorMessage } from '../../lib/formatError';
import { PASSWORD_RULES, evaluatePassword, getPasswordValidators } from '../../lib/passwordStrength';

const STRENGTH_BARS = [0, 1, 2, 3];

function ResetPasswordForm() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const token = searchParams.get('token');

	const {
		register,
		handleSubmit,
		control,
		setError,
		formState: { errors, isSubmitting },
	} = useForm({ defaultValues: { newPassword: '', confirmPassword: '' } });

	const newPasswordValue = useWatch({ control, name: 'newPassword', defaultValue: '' });
	const { hasMinLength, hasNumber, hasUpperLower, hasSpecial, strengthBars, isStrong } = evaluatePassword(newPasswordValue);

	const validators = getPasswordValidators();

	async function onSubmit(data) {
		if (!token) {
			setError('root', { message: 'This reset link is invalid or missing a token.' });
			return;
		}

		if (!isStrong) {
			setError('newPassword', { message: 'Password is too weak. Meet all the requirements below.' });
			return;
		}

		const { error } = await resetPassword({ newPassword: data.newPassword, token });

		if (error) {
			setError('root', { message: formatErrorMessage(error, 'This reset link has expired. Request a new one.') });
			return;
		}

		toast.success('Password reset. Sign in with your new password.');
		router.replace('/login');
	}

	return (
		<section className="bg-background min-h-screen flex items-center justify-center px-4">
			<div className="mx-auto w-full max-w-[420px]">
				<h1 className="text-[25px] font-bold tracking-[-0.8px] text-primary sm:text-[28px]">Set a new password</h1>

				{!token ? (
					<p className="mt-4 text-[12px] text-red-400">
						This link is missing a reset token. Request a new one from the{' '}
						<Link href="/login" className="underline transition-colors duration-500 hover:text-tertiary">
							sign-in page
						</Link>
						.
					</p>
				) : (
					<form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
						<div>
							<label htmlFor="newPassword" className="mb-1.5 block text-[12px] font-semibold text-primary">
								New password
							</label>
							<div className="relative">
								<PasswordInput
									id="newPassword"
									placeholder="Choose a new password"
									autoComplete="new-password"
									hasError={!!errors.newPassword}
									registration={register('newPassword', {
										required: 'Password is required.',
										minLength: {
											value: PASSWORD_RULES.minLength,
											message: `Password must be at least ${PASSWORD_RULES.minLength} characters.`,
										},
										validate: validators,
									})}
								/>
							</div>

							{errors.newPassword && <p className="mt-1.5 text-[11px] text-red-400">{errors.newPassword.message}</p>}

							<div className="mt-2.5 grid grid-cols-4 gap-1.5">
								{STRENGTH_BARS.map((item) => (
									<div key={item} className={`h-1 rounded-full transition-all duration-500 ${item < strengthBars ? 'bg-tertiary' : 'bg-quaternary/40'}`} />
								))}
							</div>

							<div className="mt-3 space-y-1.5">
								<PasswordRule valid={hasMinLength}>Minimum {PASSWORD_RULES.minLength} characters</PasswordRule>
								<PasswordRule valid={hasUpperLower}>Upper and lower case letters</PasswordRule>
								<PasswordRule valid={hasNumber}>At least one number</PasswordRule>
								<PasswordRule valid={hasSpecial}>At least one special character</PasswordRule>
							</div>
						</div>

						<div>
							<label htmlFor="confirmPassword" className="mb-1.5 block text-[12px] font-semibold text-primary">
								Confirm new password
							</label>
							<PasswordInput
								id="confirmPassword"
								placeholder="Re-enter your new password"
								autoComplete="new-password"
								hasError={!!errors.confirmPassword}
								registration={register('confirmPassword', {
									required: 'Please confirm your new password.',
									validate: (value) => value === newPasswordValue || 'Passwords do not match.',
								})}
							/>

							{errors.confirmPassword && <p className="mt-1.5 text-[11px] text-red-400">{errors.confirmPassword.message}</p>}
						</div>

						{errors.root && <p className="text-[12px] text-red-400">{errors.root.message}</p>}

						<button type="submit" disabled={isSubmitting} className="btn-primary mt-2 w-full">
							{isSubmitting ? 'Resetting…' : 'Reset password'}
						</button>
					</form>
				)}
			</div>
		</section>
	);
}

export default function ResetPasswordPage() {
	return (
		<Suspense fallback={<FullPageLoader />}>
			<ResetPasswordForm />
		</Suspense>
	);
}
