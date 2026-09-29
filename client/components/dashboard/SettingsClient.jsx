'use client';

import { useState } from 'react';
import { Eye, EyeOff, LogOut, Trash2, AlertTriangle } from 'lucide-react';
import { FaCheck } from 'react-icons/fa6';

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

	return (
		<div className="w-full pb-6">
			<section className="rounded-lg border border-[#302e40] bg-[#151421] p-5 sm:p-6">
				<div>
					<h2 className="text-[12px] lg:text-[16px] md:text-[14px] font-bricolage font-semibold text-primary">Personal Information</h2>
					<p className="mt-1 text-[14px] leading-4 text-secondary">Update your display name and how you identify across the platform.</p>
				</div>
				<div className="mt-4">
					<label htmlFor="fullName" className="mb-2 block text-[14px] font-medium text-primary ">
						Full Name
					</label>

					<input id="fullName" type="text" value={name} onChange={(e) => setName(e.target.value)} className="h-[38px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 text-[14px] text-primary outline-none transition placeholder:text-[#67637d] focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e]" />

					<p className="mt-2 text-[14px] leading-4 text-secondary ">Your name will be visible to collaborators and included on generated receipts and audit logs.</p>
				</div>

				<div className="mt-4 flex justify-end">
					<button type="button" className="h-[34px] rounded-md bg-tertiary px-4 text-[14px] font-medium text-black transition hover:bg-[#f5b77d] active:scale-[0.98] ">
						Save Changes
					</button>
				</div>
			</section>

			<section className="mt-5 rounded-lg border border-[#302e40] bg-[#151421] p-5 sm:p-6">
				<div>
					<h2 className="text-[14px] font-bricolage font-semibold text-primary ">Email Address</h2>

					<p className="mt-1 text-[14px] leading-4 text-secondary ">Manage the primary email address associated with this account.</p>
				</div>

				<div className="mt-5">
					<label htmlFor="email" className="mb-2 block text-[14px] font-medium text-primary ">
						Email Address
					</label>

					<input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-[38px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 text-[14px] text-primary outline-none transition placeholder:text-[#67637d] focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e]" />

					<p className="mt-2 text-[14px] leading-4 text-secondary ">Your email address is used for account security, login, and receipt notifications.</p>
				</div>

				<div className="mt-4 flex justify-end">
					<button type="button" className="h-[34px] rounded-md bg-tertiary px-4 text-[14px] font-medium text-black transition hover:bg-[#f5b77d] active:scale-[0.98] s">
						Save Changes
					</button>
				</div>
			</section>

			<section className="mt-5 rounded-lg border border-[#302e40] bg-[#151421] p-5 sm:p-6">
				<div>
					<h2 className="text-[14px] font-bricolage font-semibold text-primary ">Password</h2>

					<p className="mt-1 text-[14px] leading-4 text-secondary ">Ensure your account uses a resilient, high-entropy password.</p>
				</div>

				<div className="mt-5">
					<label htmlFor="currentPassword" className="mb-2 block text-[14px] font-medium text-primary ">
						Current Password
					</label>

					<div className="relative">
						<input id="currentPassword" type={showCurrentPassword ? 'text' : 'password'} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="••••••••••••" className="h-[38px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 pr-10 text-[14px] text-primary outline-none transition placeholder:text-[#67637d] focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e]" />

						<button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#77728e] transition hover:text-primary">
							{showCurrentPassword ? <EyeOff size={15} /> : <Eye size={15} />}
						</button>
					</div>
				</div>

				<div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div>
						<label htmlFor="newPassword" className="mb-2 block text-[14px] font-medium text-primary ">
							New Password
						</label>

						<div className="relative">
							<input id="newPassword" type={showNewPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••••••" className="h-[38px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 pr-10 text-[14px] text-primary outline-none transition placeholder:text-[#67637d] focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e]" />

							<button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#77728e] transition hover:text-primary">
								{showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
							</button>
						</div>

						<div className="mt-2 grid grid-cols-4 gap-1">
							{[1, 2, 3, 4].map((item) => (
								<div key={item} className={`h-[3px] rounded-full transition-all duration-300 ${item <= passwordStrength ? 'bg-tertiary' : 'bg-[#343145]'}`} />
							))}
						</div>

						<div className="mt-3 rounded-md border border-[#343145] bg-[#1b1927] px-3 py-2.5">
							<p className="mb-2 text-[14px] font-medium text-primary ">Password requirements:</p>

							<div className="space-y-1.5">
								<div className="flex items-center gap-2">
									<span className={`flex h-3 w-3 shrink-0 items-center justify-center rounded-full border text-[7px] transition ${hasMinLength ? 'border-tertiary bg-tertiary text-black' : 'border-[#555167] text-transparent'}`}>✓</span>

									<span className={`text-[12px] transition  ${hasMinLength ? 'text-primary' : 'text-secondary'}`}>Minimum 8 characters in length</span>
								</div>

								<div className="flex items-center gap-2">
									<span className={`flex h-3 w-3 shrink-0 items-center justify-center rounded-full border text-[7px] transition ${hasUpperLower ? 'border-tertiary bg-tertiary text-black' : 'border-[#555167] text-transparent'}`}>✓</span>

									<span className={`text-[12px] transition  ${hasUpperLower ? 'text-primary' : 'text-secondary'}`}>At least one uppercase and lowercase letter</span>
								</div>

								<div className="flex items-center gap-2">
									<span className={`flex h-3 w-3 shrink-0 items-center justify-center rounded-full border text-[7px] transition ${hasNumber ? 'border-tertiary bg-tertiary text-black' : 'border-[#555167] text-transparent'}`}>
										<FaCheck />
									</span>

									<span className={`text-[12px] transition  ${hasNumber ? 'text-primary' : 'text-secondary'}`}>At least one number</span>
								</div>

								<div className="flex items-center gap-2">
									<span className={`flex h-3 w-3 shrink-0 items-center justify-center rounded-full border text-[7px] transition ${hasSpecial ? 'border-tertiary bg-tertiary text-black' : 'border-[#555167] text-transparent'}`}>✓</span>

									<span className={`text-[12px] transition  ${hasSpecial ? 'text-primary' : 'text-secondary'}`}>At least one special character (@#$%^&*)</span>
								</div>
							</div>
						</div>
					</div>

					<div>
						<label htmlFor="confirmPassword" className="mb-2 block text-[14px] font-medium text-primary ">
							Confirm New Password
						</label>

						<div className="relative">
							<input id="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••••••" className="h-[38px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 pr-10 text-[14px] text-primary outline-none transition placeholder:text-[#67637d] focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e]" />

							<button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#77728e] transition hover:text-primary">
								{showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
							</button>
						</div>
					</div>
				</div>

				<div className="mt-4 flex justify-end">
					<button type="button" className="h-[34px] rounded-md bg-tertiary px-4 text-[14px] font-medium text-black transition hover:bg-[#f5b77d] active:scale-[0.98] ">
						Update Password
					</button>
				</div>
			</section>

			<section className="mt-5 rounded-lg border border-[#302e40] bg-[#151421] p-5 sm:p-6">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<h2 className="text-[14px] font-bricolage font-semibold text-primary ">Active Session</h2>

						<p className="mt-1 text-[14px] leading-4 text-secondary ">End your current session safely on this browser.</p>
					</div>

					<button type="button" className="flex h-[34px] items-center justify-center gap-2 rounded-md border border-[#343145] bg-[#211f30] px-4 text-[14px] font-medium text-primary transition hover:border-[#817a9e] hover:bg-[#29263b] ">
						<LogOut size={13} />
						Sign Out
					</button>
				</div>
			</section>

			<section className="mt-5 rounded-lg border border-red-500/20 bg-red-500/[0.03] p-5 sm:p-6">
				<div className="flex items-center gap-2">
					<AlertTriangle size={14} className="text-red-400" />

					<h2 className="text-[16px] font-bricolage font-semibold text-red-400">Danger Zone</h2>
				</div>
				<div className="mt-4 rounded-md border border-red-500/10 bg-[#19151c] p-4">
					<p className="text-[14px] font-medium text-primary">Delete your account</p>

					<p className="mt-1 text-[13px] leading-4 text-secondary">This action is non-reversible. Once initiated, your profile cannot be recovered.</p>
				</div>
				<label className="mt-4 flex cursor-pointer items-start gap-2">
					<input type="checkbox" checked={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.checked)} className="mt-[2px] h-3 w-3 accent-red-500" />

					<span className="text-[13px] leading-4 text-secondary">I understand that deleting my account is irreversible and all my data will be permanently wiped.</span>
				</label>

				<div className="mt-4">
					<button type="button" disabled={!deleteConfirm} className="flex h-[34px] items-center gap-2 rounded-md border border-red-500/20 bg-red-500/10 px-4 text-[14px] font-medium text-red-400 transition hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-30 ">
						<Trash2 size={13} />
						Delete Account
					</button>
				</div>
			</section>
		</div>
	);
};

export default SettingsClient;
