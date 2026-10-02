'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import PasswordInput from '../../components/ui/PasswordInput';
import PasswordRule from '../../components/ui/PasswordRule';
import { resetPassword } from '../../lib/auth-client';

export default function ResetPasswordPage() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const token = searchParams.get('token');

	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [formError, setFormError] = useState('');

	const hasMinLength = newPassword.length >= 8;
	const hasNumber = /\d/.test(newPassword);
	const hasUpperLower = /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword);
	const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);

	const strength = [hasMinLength, hasNumber, hasUpperLower, hasSpecial].filter(Boolean).length;
	const strengthBars = Math.min(strength, 4);

	const isStrong = hasMinLength && hasNumber && hasUpperLower && hasSpecial;

	async function handleSubmit(e) {
		e.preventDefault();
		setFormError('');

		if (!token) {
			setFormError('This reset link is invalid or missing a token.');
			return;
		}
		if (newPassword !== confirmPassword) {
			setFormError("Passwords don't match.");
			return;
		}
		if (!isStrong) {
			setFormError('Password is too weak. Meet all the requirements below.');
			return;
		}

		setIsSubmitting(true);
		const { error } = await resetPassword({ newPassword, token });
		setIsSubmitting(false);

		if (error) {
			setFormError(error.message ?? 'This reset link has expired. Request a new one.');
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
						<a href="/login" className="underline">
							sign-in page
						</a>
						.
					</p>
				) : (
					<form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
						<div>
							<label htmlFor="newPassword" className="mb-1.5 block text-[12px] font-semibold text-primary">
								New password
							</label>
							<div className="relative">
								<PasswordInput id="newPassword" placeholder="Choose a new password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
							</div>

							<div className="mt-2.5 grid grid-cols-4 gap-1.5">
								{[1, 2, 3, 4].map((item) => (
									<div key={item} className={`h-1 rounded-full transition-all duration-300 ${item <= strengthBars ? 'bg-tertiary' : 'bg-quaternary/40'}`} />
								))}
							</div>

							<div className="mt-3 space-y-1.5">
								<PasswordRule valid={hasMinLength}>Minimum 8 characters</PasswordRule>
								<PasswordRule valid={hasUpperLower}>Upper and lower case letters</PasswordRule>
								<PasswordRule valid={hasNumber}>At least one number</PasswordRule>
								<PasswordRule valid={hasSpecial}>At least one special character</PasswordRule>
							</div>
						</div>

						<div>
							<label htmlFor="confirmPassword" className="mb-1.5 block text-[12px] font-semibold text-primary">
								Confirm new password
							</label>
							<PasswordInput id="confirmPassword" placeholder="Re-enter your new password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
						</div>

						{formError && <p className="text-[12px] text-red-400">{formError}</p>}

						<button type="submit" disabled={isSubmitting} className="h-[38px] w-full rounded-md bg-tertiary text-[12px] font-medium text-black transition hover:bg-[#f5b77d] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50">
							{isSubmitting ? 'Resetting…' : 'Reset password'}
						</button>
					</form>
				)}
			</div>
		</section>
	);
}
