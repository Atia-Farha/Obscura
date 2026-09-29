'use client';

import { Eye, EyeOff, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { GuestGuard } from '../../components/auth/GuestGuard';
import Container from '../../components/layouts/Container';
import { authClient, signIn } from '../../lib/auth-client';

const SignIn = () => {
	const router = useRouter();
	const [showPassword, setShowPassword] = useState(false);
	const [showForgotModal, setShowForgotModal] = useState(false);

	// password management
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [formError, setFormError] = useState('');

	// forgot-password modal state
	const [forgotEmail, setForgotEmail] = useState('');
	const [forgotSubmitting, setForgotSubmitting] = useState(false);
	const [forgotSent, setForgotSent] = useState(false);

	const hasMinLength = password.length >= 8;
	const hasNumber = /\d/.test(password);
	const hasUpperLower = /[a-z]/.test(password) && /[A-Z]/.test(password);

	const isPasswordValid = hasMinLength && hasNumber && hasUpperLower;

	async function handleSubmit(e) {
		e.preventDefault();
		setFormError('');
		setIsSubmitting(true);

		const { error } = await signIn.email({ email, password });

		setIsSubmitting(false);

		if (error) {
			setFormError(error.message ?? 'Incorrect email or password.');
			return;
		}

		const redirectTo = new URLSearchParams(window.location.search).get('redirectTo') || '/dashboard';
		router.push(redirectTo);
	}

	async function handleForgotSubmit() {
		if (!forgotEmail) return;
		setForgotSubmitting(true);

		const { error } = await authClient.forgetPassword({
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
			<section className="bg-[#0f0e17]">
				<Container>
					<div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
						{/* ================= LEFT SIDE ================= */}

						<div className="relative hidden border-r border-[#302e40] bg-background px-6 py-6 sm:px-8 sm:py-8 lg:flex lg:min-h-screen lg:flex-col">
							{/* Logo */}
							<div className="flex items-center gap-2">
								<div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-tertiary">
									<div className="h-1.5 w-1.5 rounded-full bg-tertiary" />
								</div>

								<span className="font-bricolage text-[15px] font-semibold text-primary">OBSCURA</span>
							</div>

							{/* Left Content */}
							<div className="mt-12 sm:mt-16 lg:mt-20">
								<h1 className="max-w-[390px] text-[32px] font-bricolage font-bold leading-[1.05] tracking-[-1.5px] text-primary sm:text-[36px] lg:text-[42px]">Welcome back. Let&apos;s continue where you left off.</h1>

								{/* Dot Grid */}
								<div className="mt-5 grid w-[220px] grid-cols-10 gap-[6px] sm:mt-6 sm:w-[240px] sm:gap-[7px] lg:mt-8 lg:w-[260px] lg:gap-[8px]">
									{Array.from({ length: 60 }).map((_, index) => (
										<div key={index} className={`h-[15px] w-[15px] rounded-full transition-colors duration-200 sm:h-[16px] sm:w-[16px] lg:h-[18px] lg:w-[18px] ${index < Math.ceil((Math.min(password.length, 8) / 8) * 60) ? 'bg-tertiary' : 'bg-quaternary'}`} />
									))}
								</div>

								<p className="mt-2 text-[13px] text-secondary font-bricolage sm:text-[14px] lg:mt-3 lg:text-[16px]">Welcome to OBSCURA.</p>
							</div>
						</div>

						{/* ================= RIGHT SIDE ================= */}

						<div className="flex min-h-screen items-center justify-center bg-background px-4 py-6 sm:px-6 sm:py-8 md:px-8 lg:px-10 lg:py-6">
							<div className="w-full max-w-[500px] px-2 sm:px-4 md:px-6">
								{/* Heading */}
								<div className="mb-5 sm:mb-6">
									<h2 className="text-[25px] font-bold tracking-[-0.8px] text-primary sm:text-[28px] lg:text-[32px]">Welcome back</h2>

									<p className="mt-1 text-[12px] text-secondary sm:text-[14px] lg:text-[16px]">Sign in to your account to continue.</p>
								</div>

								<form className="space-y-4" onSubmit={handleSubmit} noValidate>
									{/* ================= EMAIL ================= */}

									<div>
										<label htmlFor="email" className="mb-1.5 block text-[12px] font-semibold text-primary sm:text-[13px] lg:mb-2 lg:text-[14px]">
											Email
										</label>

										<input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="h-[37px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 text-[12px] text-primary outline-none placeholder:text-[#67637d] transition focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e] sm:text-[13px] lg:text-[14px]" />
									</div>

									{/* ================= PASSWORD ================= */}

									<div>
										<div className="mb-1.5 flex items-center justify-between lg:mb-2">
											<label htmlFor="password" className="text-[12px] font-semibold text-primary sm:text-[13px] lg:text-[14px]">
												Password
											</label>

											<button type="button" onClick={() => setShowForgotModal(true)} className="text-[10px] text-secondary underline underline-offset-2 transition hover:text-primary sm:text-[12px] lg:text-[14px]">
												Forgot Password?
											</button>
										</div>

										<div className="relative">
											<input id="password" value={password} onChange={(e) => setPassword(e.target.value)} required type={showPassword ? 'text' : 'password'} placeholder="Enter your password" className="h-[37px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 pr-10 text-[12px] text-primary outline-none placeholder:text-[#67637d] focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e] sm:text-[13px] lg:text-[14px]" />

											<button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#858198]">
												{showPassword ? <EyeOff size={16} /> : <Eye size={15} />}
											</button>
										</div>
									</div>

									{formError && <p className="text-[12px] text-red-400">{formError}</p>}

									{/* ================= SIGN IN ================= */}

									<button type="submit" disabled={isSubmitting} className="h-[38px] w-full rounded-md bg-tertiary text-[12px] font-medium text-black transition hover:bg-[#f5b77d] active:scale-[0.99] disabled:opacity-50 sm:text-[13px] lg:text-[14px]">
										{isSubmitting ? 'Signing in…' : 'Sign in'}
									</button>

									{/* ================= CREATE ACCOUNT ================= */}

									<p className="text-center text-[11px] text-secondary sm:text-[12px] lg:text-[14px]">
										Don&apos;t have an account?{' '}
										<Link href="/signup" className="text-primary underline underline-offset-2">
											Create account
										</Link>
									</p>
								</form>
							</div>
						</div>
					</div>
				</Container>

				{/* ================= FORGOT PASSWORD MODAL ================= */}

				{showForgotModal && (
					<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm">
						<div className="relative w-full max-w-[420px] rounded-lg border border-[#343145] bg-background p-5 sm:p-6">
							{/* Close Button */}
							<button
								type="button"
								onClick={() => {
									setShowForgotModal(false);
									setForgotSent(false);
									setForgotEmail('');
								}}
								className="absolute right-4 top-4 text-secondary transition hover:text-primary"
							>
								<X size={18} />
							</button>

							{/* Modal Heading */}
							<div className="mb-5 pr-6">
								<h3 className="text-[20px] font-bold text-primary sm:text-[22px]">Forgot Password?</h3>

								<p className="mt-1 text-[11px] text-secondary sm:text-[12px]">Enter your email and we&apos;ll send you a verification code.</p>
							</div>

							{forgotSent ? (
								<p className="text-[12px] text-secondary sm:text-[13px]">If an account exists for that email, a reset link is on its way.</p>
							) : (
								<>
									{/* Email */}
									<div>
										<label htmlFor="forgotEmail" className="mb-2 block text-[12px] font-semibold text-primary sm:text-[13px]">
											Email
										</label>

										<input id="forgotEmail" type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} placeholder="name@example.com" className="h-[38px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 text-[12px] text-primary outline-none placeholder:text-[#67637d] transition focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e] sm:text-[13px]" />
									</div>

									{/* Submit */}
									<button type="button" onClick={handleForgotSubmit} disabled={forgotSubmitting} className="mt-4 h-[38px] w-full rounded-md bg-tertiary text-[12px] font-medium text-black transition hover:bg-[#f5b77d] active:scale-[0.99] disabled:opacity-50 sm:text-[13px] cursor-pointer">
										{forgotSubmitting ? 'Sending…' : 'Send Code'}
									</button>
								</>
							)}
						</div>
					</div>
				)}
			</section>
		</GuestGuard>
	);
};

export default SignIn;
