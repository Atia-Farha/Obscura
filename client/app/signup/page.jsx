'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import Container from '../../components/layouts/Container';
import { GuestGuard } from '../../components/auth/GuestGuard';
import { signUp } from '../../lib/auth-client';

const SignUp = () => {
	const router = useRouter();
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);

	// NOTE: added — the original design had no name field, but Better
	// Auth's default User model requires one. Flag with whoever designed
	// this if a different approach (e.g. deriving a name from the email)
	// was intended instead.
	const [name, setName] = useState('');
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [formError, setFormError] = useState('');

	// password strength validation
	const hasMinLength = password.length >= 8;
	const hasNumber = /\d/.test(password);
	const hasUpperLower = /[a-z]/.test(password) && /[A-Z]/.test(password);
	const strength = (hasMinLength ? 1 : 0) + (hasNumber ? 1 : 0) + (hasUpperLower ? 1 : 0);
	const strengthBars = strength === 3 ? 4 : strength;
	const setupProgress = Math.min(Math.round((password.length / 8) * 100), 100);

	const passwordsMatch = confirmPassword.length === 0 || confirmPassword === password;

	// password strength validation

	async function handleSubmit(e) {
		e.preventDefault();
		setFormError('');

		if (confirmPassword !== password) {
			setFormError("Passwords don't match.");
			return;
		}
		if (!(hasMinLength && hasNumber && hasUpperLower)) {
			setFormError('Password does not meet the requirements below.');
			return;
		}

		setIsSubmitting(true);
		const { error } = await signUp.email({ name, email, password });
		setIsSubmitting(false);

		if (error) {
			setFormError(error.message ?? "Couldn't create your account. Try again.");
			return;
		}

		toast.success('Account created. Check your email to verify it.');
		router.push('/login');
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
								<h1 className="max-w-[390px] text-[32px] font-bold leading-[1.05] tracking-[-1.5px] text-primary sm:text-[36px] lg:text-[42px]">Set up your account in under a minute.</h1>

								{/* Dot Grid */}
								<div className="mt-5 grid w-[220px] grid-cols-10 gap-[6px] sm:mt-6 sm:w-[240px] sm:gap-[7px] lg:mt-8 lg:w-[260px] lg:gap-[8px]">
									{Array.from({ length: 60 }).map((_, index) => {
										const filledDots = Math.floor((strength / 3) * 60);

										return <div key={index} className={`h-[15px] w-[15px] rounded-full transition-colors duration-200 sm:h-[16px] sm:w-[16px] lg:h-[18px] lg:w-[18px] ${index < filledDots ? 'bg-tertiary' : 'bg-quaternary'}`} />;
									})}
								</div>

								<p className="mt-2 text-[13px] text-secondary sm:text-[14px] lg:mt-3 lg:text-[16px]">Setup {setupProgress}% complete</p>
							</div>
						</div>

						{/* ================= RIGHT SIDE ================= */}

						<div className="flex min-h-screen items-center justify-center bg-background px-4 py-6 sm:px-6 sm:py-8 md:px-8 lg:px-10 lg:py-6">
							<div className="w-full max-w-[500px] px-2 sm:px-4 md:px-6">
								{/* Heading */}
								<div className="mb-3 sm:mb-4">
									<h2 className="text-[25px] font-bold tracking-[-0.8px] text-primary sm:text-[28px] lg:text-[32px]">Create your account</h2>

									<p className="mt-1 text-[12px] text-secondary sm:text-[14px] lg:text-[16px]">Use your email and choose a strong password.</p>
								</div>

								<form className="space-y-2" onSubmit={handleSubmit} noValidate>
									{/* ================= NAME ================= */}
									<div>
										<label htmlFor="name" className="mb-1.5 block text-[12px] font-semibold text-primary sm:text-[13px] lg:mb-2 lg:text-[14px]">
											Name
										</label>

										<input id="name" type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="h-[37px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 text-[12px] text-primary outline-none placeholder:text-[#67637d] transition focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e] sm:text-[13px] lg:text-[14px]" />
									</div>

									{/* ================= EMAIL ================= */}
									<div>
										<label htmlFor="email" className="mb-1.5 block text-[12px] font-semibold text-primary sm:text-[13px] lg:mb-2 lg:text-[14px]">
											Email
										</label>

										<input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="h-[37px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 text-[12px] text-primary outline-none placeholder:text-[#67637d] transition focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e] sm:text-[13px] lg:text-[14px]" />
									</div>

									{/* ================= PASSWORD ================= */}
									<div>
										<label htmlFor="password" className="mb-1.5 block text-[12px] font-semibold text-primary sm:text-[13px] lg:mb-2 lg:text-[14px]">
											Password
										</label>

										<div className="relative">
											<input id="password" type={showPassword ? 'text' : 'password'} placeholder="Create a password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-[37px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 pr-10 text-[12px] text-primary outline-none placeholder:text-[#67637d] focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e] sm:text-[13px] lg:text-[14px]" />

											<button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#858198]">
												{showPassword ? <EyeOff size={16} /> : <Eye size={15} />}
											</button>
										</div>

										{/* Password Strength */}
										<div className="mt-1 grid grid-cols-4 gap-1">
											{Array.from({ length: 4 }).map((_, index) => (
												<div key={index} className={`h-[3px] rounded-full transition-colors duration-200 ${index < strengthBars ? 'bg-tertiary' : 'bg-[#3a374b]'}`} />
											))}
										</div>

										<p className="mt-1 text-[11px] text-secondary sm:text-[12px] lg:mt-1.5 lg:text-[14px]">Enter a password</p>

										{/* Password Requirements */}
										<div className="mt-1.5 space-y-1 text-[11px] text-secondary sm:text-[12px] lg:mt-2 lg:text-[14px]">
											<PasswordRequirement valid={hasMinLength}>At least 8 characters</PasswordRequirement>

											<PasswordRequirement valid={hasNumber}>One number</PasswordRequirement>

											<PasswordRequirement valid={hasUpperLower}>Upper and lower case letters</PasswordRequirement>
										</div>
									</div>

									{/* ================= CONFIRM PASSWORD ================= */}
									<div>
										<label htmlFor="confirmPassword" className="mb-1.5 block text-[12px] font-semibold text-primary sm:text-[13px] lg:mb-2 lg:text-[14px]">
											Confirm password
										</label>

										<div className="relative">
											<input id="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter your password" className="h-[37px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 pr-10 text-[12px] text-primary outline-none placeholder:text-[#67637d] focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e] sm:text-[13px] lg:text-[14px]" />

											<button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#858198]">
												{showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
											</button>
										</div>
										{!passwordsMatch && <p className="mt-1 text-[11px] text-red-400">Passwords don&apos;t match</p>}
									</div>

									{formError && <p className="text-[12px] text-red-400">{formError}</p>}

									{/* ================= CREATE ACCOUNT ================= */}
									<button type="submit" disabled={isSubmitting} className="mt-1 h-[38px] w-full rounded-md bg-tertiary text-[12px] font-medium text-black transition hover:bg-[#f5b77d] active:scale-[0.99] disabled:opacity-50 sm:text-[13px] lg:text-[14px]">
										{isSubmitting ? 'Creating account…' : 'Create account'}
									</button>

									{/* ================= TERMS ================= */}
									<p className="pt-0.5 text-[11px] leading-[1.4] text-[#858198] sm:text-[12px] lg:text-[14px]">
										By creating an account you agree to the{' '}
										<Link href="#" className="text-primary underline underline-offset-2">
											Terms
										</Link>{' '}
										and{' '}
										<Link href="#" className="text-primary underline underline-offset-2">
											Privacy
										</Link>
										<br />
										<Link href="#" className="text-primary underline underline-offset-2">
											Policy
										</Link>
									</p>

									{/* ================= LOGIN ================= */}
									<p className="pt-1 text-center text-[11px] text-secondary sm:text-[12px] lg:text-[14px]">
										Already have an account?{' '}
										<Link href="/login" className="text-primary underline underline-offset-2">
											Log in
										</Link>
									</p>
								</form>
							</div>
						</div>
					</div>
				</Container>
			</section>
		</GuestGuard>
	);
};

/* ================= PASSWORD REQUIREMENT ================= */

function PasswordRequirement({ children, valid }) {
	return (
		<div className="flex items-center gap-1.5 text-[11px] text-[#9995aa] sm:gap-2 sm:text-[12px] lg:text-[14px]">
			<span className={`h-2.5 w-2.5 shrink-0 rounded-full border sm:h-3 sm:w-3 transition-colors duration-200 ${valid ? 'border-tertiary bg-tertiary' : 'border-[#5a566d] bg-transparent'}`} />

			<span>{children}</span>
		</div>
	);
}

export default SignUp;
