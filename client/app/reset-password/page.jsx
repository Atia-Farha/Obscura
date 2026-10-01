'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import Container from '../../components/layouts/Container';
import { resetPassword } from '../../lib/auth-client';

export default function ResetPasswordPage() {
	const router = useRouter();
	const [token, setToken] = useState(null);
	const [showPassword, setShowPassword] = useState(false);
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [formError, setFormError] = useState('');

	useEffect(() => {
		setToken(new URLSearchParams(window.location.search).get('token'));
	}, []);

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

		setIsSubmitting(true);
		const { error } = await resetPassword({ newPassword, token });
		setIsSubmitting(false);

		if (error) {
			setFormError(error.message ?? 'This reset link has expired. Request a new one.');
			return;
		}

		toast.success('Password reset. Sign in with your new password.');
		router.push('/login');
	}

	return (
		<section className="bg-[#0f0e17] min-h-screen flex items-center justify-center">
			<Container>
				<div className="mx-auto w-full max-w-[420px]">
					<h1 className="text-[25px] font-bold tracking-[-0.8px] text-primary sm:text-[28px]">Set a new password</h1>

					{token === null ? (
						<p className="mt-4 text-[12px] text-secondary">Loading…</p>
					) : !token ? (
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
									<input id="newPassword" type={showPassword ? 'text' : 'password'} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="h-[37px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 pr-10 text-[12px] text-primary outline-none placeholder:text-[#67637d] focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e]" />
									<button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#858198]">
										{showPassword ? <EyeOff size={16} /> : <Eye size={15} />}
									</button>
								</div>
							</div>

							<div>
								<label htmlFor="confirmPassword" className="mb-1.5 block text-[12px] font-semibold text-primary">
									Confirm new password
								</label>
								<input id="confirmPassword" type={showPassword ? 'text' : 'password'} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="h-[37px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 text-[12px] text-primary outline-none placeholder:text-[#67637d] focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e]" />
							</div>

							{formError && <p className="text-[12px] text-red-400">{formError}</p>}

							<button type="submit" disabled={isSubmitting} className="h-[38px] w-full rounded-md bg-tertiary text-[12px] font-medium text-black transition hover:bg-[#f5b77d] active:scale-[0.99] disabled:opacity-50">
								{isSubmitting ? 'Resetting…' : 'Reset password'}
							</button>
						</form>
					)}
				</div>
			</Container>
		</section>
	);
}
