'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { AuthGuard } from '../../../components/auth/AuthGuard';
import Container from '../../../components/layouts/Container';
import { authClient, signOut, useSession } from '../../../lib/auth-client';

function SettingsContent() {
	const router = useRouter();
	const { data: session } = useSession();
	const user = session?.user;

	// ---- profile ----
	const [name, setName] = useState(user?.name ?? '');
	const [email, setEmail] = useState(user?.email ?? '');
	const [profileSubmitting, setProfileSubmitting] = useState(false);

	async function handleProfileSubmit(e) {
		e.preventDefault();
		setProfileSubmitting(true);

		const nameResult = await authClient.updateUser({ name });
		let emailResult = {};
		if (email !== user?.email) {
			emailResult = await authClient.changeEmail({ newEmail: email });
		}

		setProfileSubmitting(false);
		const error = nameResult.error ?? emailResult.error;
		if (error) {
			toast.error(error.message ?? "Couldn't update your profile.");
			return;
		}
		toast.success('Profile updated.');
	}

	// ---- password ----
	const [currentPassword, setCurrentPassword] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [confirmNewPassword, setConfirmNewPassword] = useState('');
	const [passwordSubmitting, setPasswordSubmitting] = useState(false);

	async function handlePasswordSubmit(e) {
		e.preventDefault();
		if (newPassword !== confirmNewPassword) {
			toast.error("Passwords don't match.");
			return;
		}

		setPasswordSubmitting(true);
		const { error } = await authClient.changePassword({
			currentPassword,
			newPassword,
			revokeOtherSessions: true,
		});
		setPasswordSubmitting(false);

		if (error) {
			toast.error(error.message ?? "Couldn't change your password.");
			return;
		}
		toast.success('Password changed.');
		setCurrentPassword('');
		setNewPassword('');
		setConfirmNewPassword('');
	}

	// ---- delete account ----
	const [confirmingDelete, setConfirmingDelete] = useState(false);
	const [deletePassword, setDeletePassword] = useState('');
	const [deleteSubmitting, setDeleteSubmitting] = useState(false);

	async function handleDelete(e) {
		e.preventDefault();
		setDeleteSubmitting(true);
		const { error } = await authClient.deleteUser({ password: deletePassword });
		setDeleteSubmitting(false);

		if (error) {
			toast.error(error.message ?? "Couldn't delete your account.");
			return;
		}
		toast.success('Account deleted.');
		router.push('/login');
	}

	async function handleSignOut() {
		await signOut();
		router.push('/login');
	}

	const inputClass = 'h-[37px] w-full rounded-md border border-[#343145] bg-[#211f30] px-3 text-[12px] text-primary outline-none placeholder:text-[#67637d] transition focus:border-[#817a9e] focus:ring-1 focus:ring-[#817a9e] sm:text-[13px]';
	const labelClass = 'mb-1.5 block text-[12px] font-semibold text-primary sm:text-[13px]';
	const buttonClass = 'h-[38px] rounded-md bg-tertiary px-4 text-[12px] font-medium text-black transition hover:bg-[#f5b77d] active:scale-[0.99] disabled:opacity-50 sm:text-[13px]';

	return (
		<section className="bg-[#0f0e17] min-h-screen py-10">
			<Container>
				<div className="mx-auto w-full max-w-[560px] space-y-8">
					<div className="flex items-center justify-between">
						<h1 className="text-[25px] font-bold text-primary sm:text-[28px]">Account settings</h1>
						<button onClick={handleSignOut} className="text-[12px] text-secondary underline underline-offset-2 hover:text-primary">
							Sign out
						</button>
					</div>

					{/* Profile */}
					<div className="rounded-lg border border-[#302e40] p-5">
						<h2 className="text-[16px] font-semibold text-primary">Profile</h2>
						<form className="mt-4 space-y-3" onSubmit={handleProfileSubmit}>
							<div>
								<label htmlFor="name" className={labelClass}>Name</label>
								<input id="name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
							</div>
							<div>
								<label htmlFor="email" className={labelClass}>Email</label>
								<input id="email" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
							</div>
							<button type="submit" disabled={profileSubmitting} className={buttonClass}>
								{profileSubmitting ? 'Saving…' : 'Save changes'}
							</button>
						</form>
					</div>

					{/* Password */}
					<div className="rounded-lg border border-[#302e40] p-5">
						<h2 className="text-[16px] font-semibold text-primary">Password</h2>
						<form className="mt-4 space-y-3" onSubmit={handlePasswordSubmit}>
							<div>
								<label htmlFor="currentPassword" className={labelClass}>Current password</label>
								<input id="currentPassword" type="password" className={inputClass} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
							</div>
							<div>
								<label htmlFor="newPassword" className={labelClass}>New password</label>
								<input id="newPassword" type="password" className={inputClass} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
							</div>
							<div>
								<label htmlFor="confirmNewPassword" className={labelClass}>Confirm new password</label>
								<input id="confirmNewPassword" type="password" className={inputClass} value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} />
							</div>
							<button type="submit" disabled={passwordSubmitting} className={buttonClass}>
								{passwordSubmitting ? 'Changing…' : 'Change password'}
							</button>
						</form>
					</div>

					{/* Danger zone */}
					<div className="rounded-lg border border-red-900/50 bg-red-950/20 p-5">
						<h2 className="text-[16px] font-semibold text-primary">Danger zone</h2>
						{!confirmingDelete ? (
							<button onClick={() => setConfirmingDelete(true)} className="mt-4 h-[38px] rounded-md border border-red-800 px-4 text-[12px] font-medium text-red-400 hover:bg-red-950/40">
								Delete my account
							</button>
						) : (
							<form className="mt-4 space-y-3" onSubmit={handleDelete}>
								<p className="text-[12px] text-red-400">This permanently deletes your account. Enter your password to confirm.</p>
								<input type="password" placeholder="Password" className={inputClass} value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} />
								<div className="flex gap-3">
									<button type="submit" disabled={deleteSubmitting} className="h-[38px] rounded-md bg-red-600 px-4 text-[12px] font-medium text-white hover:bg-red-700 disabled:opacity-50">
										{deleteSubmitting ? 'Deleting…' : 'Permanently delete'}
									</button>
									<button type="button" onClick={() => setConfirmingDelete(false)} className="h-[38px] rounded-md border border-[#343145] px-4 text-[12px] text-secondary hover:text-primary">
										Cancel
									</button>
								</div>
							</form>
						)}
					</div>
				</div>
			</Container>
		</section>
	);
}

export default function SettingsPage() {
	return (
		<AuthGuard>
			<SettingsContent />
		</AuthGuard>
	);
}
