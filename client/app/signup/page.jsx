'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import CobeGlobe from '../../components/layouts/CobeGlobe';

/* ─── Shared input / label styles ─── */
const inputClass = 'h-10 w-full rounded-lg border border-quaternary/80 bg-[#1a182a] px-3.5 text-[13px] text-primary outline-none placeholder:text-secondary/40 transition focus:border-secondary/60 focus:ring-2 focus:ring-secondary/20';

const labelClass = 'mb-1.5 block text-[12px] font-semibold text-primary sm:text-[13px]';

/* ─── Password strength helpers ─── */
const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Strong'];

export default function SignUp() {
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);
	const [password, setPassword] = useState('');

	// Derive strength from password
	const hasMinLength = password.length >= 8;
	const hasNumber = /\d/.test(password);
	const hasUpperLower = /[a-z]/.test(password) && /[A-Z]/.test(password);
	const strength = (hasMinLength ? 1 : 0) + (hasNumber ? 1 : 0) + (hasUpperLower ? 1 : 0);
	const strengthBars = strength === 3 ? 4 : strength;

	return (
		/* ── Full-viewport two-column split ── */
		<div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
			{/* ── LEFT: branding + globe (desktop only) ── */}
			<div className="hidden flex-col border-r border-quaternary/60 bg-background px-8 py-7 lg:flex">
				<Logo />
				<div className="flex flex-1 items-center justify-center">
					<CobeGlobe />
				</div>
			</div>

			{/* ── RIGHT: sign-up form ── */}
			<div className="flex min-h-screen flex-col bg-background">
				{/* Mobile-only top logo bar */}
				<div className="flex items-center px-5 pt-6 lg:hidden">
					<Logo />
				</div>

				{/* Centered form */}
				<div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 sm:py-12">
					<div className="w-full max-w-[400px]">
						{/* Heading */}
						<div className="mb-6">
							<h1 className="text-[26px] font-bold tracking-tight text-primary sm:text-[30px]">Create your account</h1>
							<p className="mt-1.5 text-[13px] text-secondary sm:text-[14px]">Use your email and choose a strong password.</p>
						</div>

						<form className="space-y-4">
							{/* Email */}
							<div>
								<label htmlFor="email" className={labelClass}>
									Email
								</label>
								<input id="email" type="email" placeholder="name@example.com" autoComplete="email" className={inputClass} />
							</div>

							{/* Password */}
							<div>
								<label htmlFor="password" className={labelClass}>
									Password
								</label>
								<div className="relative">
									<input id="password" type={showPassword ? 'text' : 'password'} placeholder="Create a password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={`${inputClass} pr-10`} />
									<button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary transition hover:text-primary">
										{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
									</button>
								</div>

								{/* Strength bars */}
								<div className="mt-2.5 space-y-2">
									<div className="flex items-center gap-1.5">
										{Array.from({ length: 4 }).map((_, i) => (
											<div key={i} className={`h-[3px] flex-1 rounded-full transition-colors duration-300 ${i < strengthBars ? 'bg-tertiary' : 'bg-quaternary/60'}`} />
										))}
										<span className="w-10 shrink-0 text-right text-[10px] font-medium text-secondary">{password ? STRENGTH_LABELS[strength] : ''}</span>
									</div>

									{/* Requirements */}
									<div className="space-y-1">
										<PasswordRequirement valid={hasMinLength}>At least 8 characters</PasswordRequirement>
										<PasswordRequirement valid={hasNumber}>One number</PasswordRequirement>
										<PasswordRequirement valid={hasUpperLower}>Upper & lower case letters</PasswordRequirement>
									</div>
								</div>
							</div>

							{/* Confirm Password */}
							<div>
								<label htmlFor="confirmPassword" className={labelClass}>
									Confirm password
								</label>
								<div className="relative">
									<input id="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} placeholder="Re-enter your password" autoComplete="new-password" className={`${inputClass} pr-10`} />
									<button type="button" onClick={() => setShowConfirmPassword((v) => !v)} aria-label={showConfirmPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary transition hover:text-primary">
										{showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
									</button>
								</div>
							</div>

							{/* Submit */}
							<button type="submit" className="mt-2 h-10 w-full rounded-lg bg-tertiary text-[13px] font-semibold text-background transition hover:bg-tertiary/85 active:scale-[0.99]">
								Create account
							</button>

							{/* Footer */}
							<p className="pt-1 text-center text-[12px] text-secondary">
								Already have an account?{' '}
								<Link href="/login" className="font-medium text-primary underline underline-offset-2">
									Log in
								</Link>
							</p>
						</form>
					</div>
				</div>
			</div>
		</div>
	);
}

/* ─── Logo mark ─── */
function Logo() {
	return (
		<div className="flex items-center gap-2">
			<div className="flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-tertiary">
				<div className="h-1.5 w-1.5 rounded-full bg-tertiary shadow-[0_0_6px_rgba(242,174,112,0.8)]" />
			</div>
			<span className="font-bricolage text-[15px] font-semibold tracking-[0.14em] text-primary">OBSCURA</span>
		</div>
	);
}

/* ─── Password requirement row ─── */
function PasswordRequirement({ children, valid }) {
	return (
		<div className="flex items-center gap-2 text-[11px] text-secondary sm:text-[12px]">
			<span className={`h-2.5 w-2.5 shrink-0 rounded-full border transition-colors duration-200 ${valid ? 'border-tertiary bg-tertiary' : 'border-secondary/40 bg-transparent'}`} />
			<span className={valid ? 'text-primary' : ''}>{children}</span>
		</div>
	);
}
