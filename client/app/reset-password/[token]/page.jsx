'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import AuthShell, { AuthShellHeading } from '../../../components/layouts/AuthShell';
import FullPageLoader from '../../../components/ui/FullPageLoader';
import FormError from '../../../components/ui/FormError';
import PasswordInput from '../../../components/ui/PasswordInput';
import PasswordRule from '../../../components/ui/PasswordRule';
import { resetPassword } from '../../../lib/auth-client';
import { formatErrorMessage } from '../../../lib/formatError';
import { labelClass } from '../../../lib/fieldClasses';
import { PASSWORD_RULES, evaluatePassword, getPasswordValidators } from '../../../lib/passwordStrength';

const STRENGTH_BARS = [0, 1, 2, 3];

function ResetPasswordForm() {
	const router = useRouter();
	const params = useParams();
	const token = typeof params?.token === 'string' ? params.token : null;
	const [inFlight, setInFlight] = useState(false);

	const {
		register,
		handleSubmit,
		control,
		formState: { errors, isSubmitting },
	} = useForm({ defaultValues: { newPassword: '', confirmPassword: '' } });

	const newPasswordValue = useWatch({ control, name: 'newPassword', defaultValue: '' });
	const { hasMinLength, hasNumber, hasUpperLower, hasSpecial, strengthBars } = evaluatePassword(newPasswordValue);

	const validators = getPasswordValidators();
	const isBusy = isSubmitting || inFlight;

	async function onSubmit(data) {
		if (inFlight) return;
		setInFlight(true);

		const cleanToken = (token || '').trim();
		if (!cleanToken) {
			toast.error('This reset link is invalid or has expired.');
			router.replace('/login?error=invalid_reset_link');
			setInFlight(false);
			return;
		}

		const promise = resetPassword({
			newPassword: data.newPassword,
			token: cleanToken,
		}).then(({ data: resData, error }) => {
			if (error) throw error;
			return resData;
		});

		try {
			await toast.promise(promise, {
				loading: 'Resetting password…',
				success: 'Password reset successfully! Redirecting to login…',
				error: (err) => formatErrorMessage(err, 'This reset link has expired or is invalid. Request a new one.'),
			});
			router.replace('/login?reset=success');
		} catch {
			setInFlight(false);
		}
	}

	if (!token) {
		return (
			<AuthShell>
				<AuthShellHeading title="Invalid reset link" description="This password reset link is missing a token or has expired." />
				<div className="mt-6">
					<Link href="/" className="btn-primary w-full">
						Go home
					</Link>
				</div>
			</AuthShell>
		);
	}

	return (
		<AuthShell>
			<AuthShellHeading title="Set a new password" description="Enter a new password for your account." />

			<form className="mt-8 space-y-4 text-left" onSubmit={handleSubmit(onSubmit)} noValidate>
				<div>
					<label htmlFor="newPassword" className={labelClass}>
						New password
					</label>
					<PasswordInput
						id="newPassword"
						placeholder="••••••••"
						autoComplete="new-password"
						hasError={!!errors.newPassword}
						registration={register('newPassword', {
							required: 'Password is required.',
							minLength: {
								value: PASSWORD_RULES.minLength,
								message: `Use at least ${PASSWORD_RULES.minLength} characters.`,
							},
							validate: validators,
						})}
					/>
					{errors.newPassword && <FormError>{errors.newPassword.message}</FormError>}

					<div className="mt-2 grid grid-cols-4 gap-1">
						{STRENGTH_BARS.map((item) => (
							<div key={item} className={`h-0.5 rounded-full ${item < strengthBars ? 'bg-tertiary' : 'bg-quaternary/50'}`} />
						))}
					</div>

					<div className="mt-3 space-y-1">
						<PasswordRule valid={hasMinLength}>{PASSWORD_RULES.minLength}+ characters</PasswordRule>
						<PasswordRule valid={hasUpperLower}>Upper and lowercase</PasswordRule>
						<PasswordRule valid={hasNumber}>A number</PasswordRule>
						<PasswordRule valid={hasSpecial}>A special character</PasswordRule>
					</div>
				</div>

				<div>
					<label htmlFor="confirmPassword" className={labelClass}>
						Confirm password
					</label>
					<PasswordInput
						id="confirmPassword"
						placeholder="••••••••"
						autoComplete="new-password"
						hasError={!!errors.confirmPassword}
						registration={register('confirmPassword', {
							required: 'Please confirm your password.',
							validate: (value) => value === newPasswordValue || 'Passwords do not match.',
						})}
					/>
					{errors.confirmPassword && <FormError>{errors.confirmPassword.message}</FormError>}
				</div>

				<button type="submit" disabled={isBusy} className="btn-primary mt-2 w-full">
					Reset password
				</button>
			</form>
		</AuthShell>
	);
}

export default function ResetPasswordPage() {
	return (
		<Suspense fallback={<FullPageLoader />}>
			<ResetPasswordForm />
		</Suspense>
	);
}
