'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Eye, EyeOff, LogOut, Trash2, AlertTriangle } from 'lucide-react';

function Card({ children, accent = false, danger = false, className = '' }) {
	return (
		<section className={`relative overflow-hidden rounded-2xl border backdrop-blur-sm transition-all duration-200 ${danger ? 'border-red-500/25 bg-gradient-to-br from-red-500/[0.04] via-quaternary/15 to-quaternary/20' : accent ? 'border-tertiary/40 bg-gradient-to-br from-quaternary/30 via-quaternary/15 to-quaternary/20 shadow-[0_0_0_1px_rgba(242,174,112,0.08)]' : 'border-quaternary/70 bg-gradient-to-br from-quaternary/30 via-quaternary/15 to-quaternary/20'} ${className}`}>
			{accent && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-tertiary/60 to-transparent" />}
			{children}
		</section>
	);
}

function CardHeader({ eyebrow, title, description, action }) {
	return (
		<div className="flex items-start justify-between gap-4">
			<div className="space-y-1.5">
				{eyebrow && <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-tertiary/80">{eyebrow}</span>}
				<h2 className="font-bricolage text-[17px] font-semibold tracking-tight text-primary sm:text-[19px]">{title}</h2>
				{description && <p className="max-w-md text-[12.5px] leading-relaxed text-secondary">{description}</p>}
			</div>
			{action}
		</div>
	);
}

const inputClass = 'h-10 w-full rounded-lg border border-quaternary bg-[#1d1b2c]/80 px-3.5 text-[13px] text-primary outline-none transition-all placeholder:text-secondary/50 hover:border-quaternary/80 focus:border-tertiary/60 focus:bg-[#1d1b2c] focus:shadow-[0_0_0_3px_rgba(242,174,112,0.15)]';
const labelClass = 'mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary';

const SettingsClient = () => {
	// PERSONAL INFORMATION
	const [name, setName] = useState('Alex Morgan');
	const [email, setEmail] = useState('alex.morgan@example.com');
	// PASSWORD
	const [currentPassword, setCurrentPassword] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [showCurrentPassword, setShowCurrentPassword] = useState(false);
	const [showNewPassword, setShowNewPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);
	// DELETE ACCOUNT
	const [deleteConfirm, setDeleteConfirm] = useState(false);

	// PASSWORD REQUIREMENTS
	const hasMinLength = newPassword.length >= 8;
	const hasUpperLower = /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword);
	const hasNumber = /\d/.test(newPassword);
	const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
	// PASSWORD STRENGTH
	const passwordStrength = [hasMinLength, hasUpperLower, hasNumber, hasSpecial].filter(Boolean).length;

	const handleSaveName = () => {
		if (!name.trim()) {
			toast.error('Full name cannot be empty.');
			return;
		}
		toast.success('Personal information updated.');
	};

	const handleSaveEmail = () => {
		if (!email.trim() || !email.includes('@')) {
			toast.error('Please enter a valid email address.');
			return;
		}
		toast.success('Email address updated.');
	};

	const handleUpdatePassword = () => {
		if (!currentPassword) {
			toast.error('Please enter your current password.');
			return;
		}
		if (newPassword !== confirmPassword) {
			toast.error('New passwords do not match.');
			return;
		}
		if (passwordStrength < 4) {
			toast.error('Please meet all password requirements.');
			return;
		}
		toast.success('Password updated successfully.');
		setCurrentPassword('');
		setNewPassword('');
		setConfirmPassword('');
	};

	const handleSignOut = () => {
		toast.info('Signed out of session.');
	};

	const handleDeleteAccount = () => {
		if (!deleteConfirm) return;
		toast.error('Account deletion request initiated.');
	};

	return (
		<div className="space-y-6">
			{/* Personal Information */}
			<Card className="p-5 sm:p-7">
				<div className="mb-6">
					<CardHeader eyebrow="Profile" title="Personal Information" description="Update your display name and how you identify across the platform." />
				</div>

				<div className="space-y-4">
					<div>
						<label htmlFor="fullName" className={labelClass}>
							Full Name
						</label>
						<input id="fullName" type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Your full name" />
						<p className="mt-2 text-[12px] leading-relaxed text-secondary">Your name will be visible to collaborators and included on generated receipts and audit logs.</p>
					</div>

					<div className="flex justify-end pt-2">
						<button type="button" onClick={handleSaveName} className="h-10 rounded-lg bg-tertiary px-5 text-[13px] font-semibold text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-200 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98]">
							Save Changes
						</button>
					</div>
				</div>
			</Card>

			{/* Email Address */}
			<Card className="p-5 sm:p-7">
				<div className="mb-6">
					<CardHeader eyebrow="Account" title="Email Address" description="Manage the primary email address associated with this account." />
				</div>

				<div className="space-y-4">
					<div>
						<label htmlFor="email" className={labelClass}>
							Email Address
						</label>
						<input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="you@example.com" />
						<p className="mt-2 text-[12px] leading-relaxed text-secondary">Your email address is used for account security, sign-in, and receipt notifications.</p>
					</div>

					<div className="flex justify-end pt-2">
						<button type="button" onClick={handleSaveEmail} className="h-10 rounded-lg bg-tertiary px-5 text-[13px] font-semibold text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-200 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98]">
							Save Changes
						</button>
					</div>
				</div>
			</Card>

			{/* Password */}
			<Card className="p-5 sm:p-7">
				<div className="mb-6">
					<CardHeader eyebrow="Security" title="Password" description="Ensure your account uses a resilient, high-entropy password." />
				</div>

				<div className="space-y-5">
					<div>
						<label htmlFor="currentPassword" className={labelClass}>
							Current Password
						</label>
						<div className="relative">
							<input id="currentPassword" type={showCurrentPassword ? 'text' : 'password'} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="••••••••••••" className={`${inputClass} pr-10`} />
							<button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary transition hover:text-primary">
								{showCurrentPassword ? <EyeOff size={15} /> : <Eye size={15} />}
							</button>
						</div>
					</div>

					<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
						<div>
							<label htmlFor="newPassword" className={labelClass}>
								New Password
							</label>
							<div className="relative">
								<input id="newPassword" type={showNewPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••••••" className={`${inputClass} pr-10`} />
								<button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary transition hover:text-primary">
									{showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
								</button>
							</div>

							<div className="mt-2.5 grid grid-cols-4 gap-1.5">
								{[1, 2, 3, 4].map((item) => (
									<div key={item} className={`h-1 rounded-full transition-all duration-300 ${item <= passwordStrength ? 'bg-tertiary' : 'bg-quaternary/40'}`} />
								))}
							</div>
						</div>

						<div>
							<label htmlFor="confirmPassword" className={labelClass}>
								Confirm New Password
							</label>
							<div className="relative">
								<input id="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••••••" className={`${inputClass} pr-10`} />
								<button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary transition hover:text-primary">
									{showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
								</button>
							</div>
						</div>
					</div>

					<div className="w-full rounded-xl border border-quaternary/60 bg-quaternary/15 p-4">
						<p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">Password requirements</p>

						<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
							<div className="flex items-center gap-2">
								<span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] transition ${hasMinLength ? 'border-tertiary bg-tertiary text-background font-bold' : 'border-quaternary/70 text-transparent'}`}>✓</span>
								<span className={`text-[12px] transition ${hasMinLength ? 'text-primary font-medium' : 'text-secondary'}`}>Minimum 8 characters in length</span>
							</div>

							<div className="flex items-center gap-2">
								<span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] transition ${hasUpperLower ? 'border-tertiary bg-tertiary text-background font-bold' : 'border-quaternary/70 text-transparent'}`}>✓</span>
								<span className={`text-[12px] transition ${hasUpperLower ? 'text-primary font-medium' : 'text-secondary'}`}>At least one uppercase and lowercase letter</span>
							</div>

							<div className="flex items-center gap-2">
								<span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] transition ${hasNumber ? 'border-tertiary bg-tertiary text-background font-bold' : 'border-quaternary/70 text-transparent'}`}>✓</span>
								<span className={`text-[12px] transition ${hasNumber ? 'text-primary font-medium' : 'text-secondary'}`}>At least one number</span>
							</div>

							<div className="flex items-center gap-2">
								<span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] transition ${hasSpecial ? 'border-tertiary bg-tertiary text-background font-bold' : 'border-quaternary/70 text-transparent'}`}>✓</span>
								<span className={`text-[12px] transition ${hasSpecial ? 'text-primary font-medium' : 'text-secondary'}`}>At least one special character (@#$%^&*)</span>
							</div>
						</div>
					</div>

					<div className="flex justify-end pt-2">
						<button type="button" onClick={handleUpdatePassword} className="h-10 rounded-lg bg-tertiary px-5 text-[13px] font-semibold text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-200 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98]">
							Update Password
						</button>
					</div>
				</div>
			</Card>

			{/* Active Session */}
			<Card className="p-5 sm:p-7">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<CardHeader eyebrow="Session" title="Active Session" description="End your current session safely on this browser." />

					<button type="button" onClick={handleSignOut} className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-quaternary bg-quaternary/30 px-4 text-[13px] font-medium text-primary transition-colors hover:bg-quaternary/60">
						<LogOut size={14} />
						Sign Out
					</button>
				</div>
			</Card>

			{/* Danger Zone */}
			<Card danger className="p-5 sm:p-7">
				<div className="mb-5 flex items-center gap-2">
					<AlertTriangle size={16} className="text-red-400" />
					<CardHeader eyebrow="Danger Zone" title="Delete Account" description="Permanently wipe your account and all associated data." />
				</div>

				<div className="rounded-xl border border-red-500/15 bg-red-500/5 p-4">
					<p className="text-[13px] font-semibold text-primary">Delete your account</p>
					<p className="mt-1 text-[12px] leading-relaxed text-secondary">This action is non-reversible. Once initiated, your profile cannot be recovered.</p>
				</div>

				<label className="mt-4 flex cursor-pointer items-start gap-2.5">
					<input type="checkbox" checked={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-quaternary bg-[#1d1b2c] accent-red-500" />
					<span className="text-[12px] leading-relaxed text-secondary">I understand that deleting my account is irreversible and all my data will be permanently wiped.</span>
				</label>

				<div className="mt-5">
					<button type="button" disabled={!deleteConfirm} onClick={handleDeleteAccount} className="flex h-10 items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/15 px-5 text-[13px] font-semibold text-red-400 transition-all hover:bg-red-500/25 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30">
						<Trash2 size={14} />
						Delete Account
					</button>
				</div>
			</Card>
		</div>
	);
};

export default SettingsClient;
