'use client';

import { AlertTriangle, LogOut, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { authClient, signOut, useSession } from '../../lib/auth-client';
import { fieldClass, labelClass } from '../../lib/fieldClasses';
import { formatErrorMessage } from '../../lib/formatError';
import { PASSWORD_RULES, evaluatePassword, getPasswordValidators } from '../../lib/passwordStrength';
import { updateMe, deleteMe } from '../../lib/user';
import { Card, CardHeader } from '../ui/Card';
import PageLoader from '../ui/PageLoader';
import PasswordInput from '../ui/PasswordInput';
import PasswordRule from '../ui/PasswordRule';

const SettingsClient = () => {
	const { data: session, isPending: sessionLoading, refetch: refetchSession } = useSession();

	if (sessionLoading) {
		return <PageLoader label="Loading settings…" />;
	}

	return (
		<div className="space-y-6">
			<NameCard user={session?.user} refetchSession={refetchSession} />
			<EmailCard user={session?.user} />
			<PasswordCard />
			<SessionCard />
			<DeleteCard />
		</div>
	);
};

function NameCard({ user, refetchSession }) {
	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isSubmitting },
	} = useForm({
		defaultValues: {
			fullName: user?.name ?? '',
		},
		mode: 'onChange',
	});

	useEffect(() => {
		if (user?.name !== undefined) {
			reset({ fullName: user.name });
		}
	}, [user?.name, reset]);

	const onSave = async (data) => {
		try {
			await updateMe({ name: data.fullName });
		} catch (err) {
			toast.error(formatErrorMessage(err, "Couldn't update your name."));
			return;
		}

		toast.success('Personal information updated.');

		await refetchSession?.();
	};

	return (
		<Card className="p-5 sm:p-7">
			<div className="mb-6">
				<CardHeader eyebrow="Profile" title="Personal Information" description="Update your display name and how you identify across the platform." />
			</div>

			<form onSubmit={handleSubmit(onSave)} noValidate>
				<div className="space-y-4">
					<div>
						<label htmlFor="fullName" className={labelClass}>
							Full Name
						</label>

						<input
							id="fullName"
							type="text"
							placeholder="Your full name"
							className={fieldClass(errors.fullName)}
							{...register('fullName', {
								required: 'Full name cannot be empty.',
								minLength: {
									value: 2,
									message: 'Name must be at least 2 characters.',
								},
							})}
						/>

						{errors.fullName ? <p className="mt-1.5 text-[12px] text-red-400">{errors.fullName.message}</p> : <p className="mt-2 text-[12px] leading-relaxed text-secondary">Your name will be visible to collaborators and included on generated receipts and audit logs.</p>}
					</div>

					<div className="flex justify-end pt-2">
						<button type="submit" disabled={isSubmitting} className="btn-primary">
							{isSubmitting ? 'Saving…' : 'Save Changes'}
						</button>
					</div>
				</div>
			</form>
		</Card>
	);
}

function EmailCard({ user }) {
	const router = useRouter();

	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isSubmitting },
	} = useForm({
		defaultValues: {
			email: user?.email ?? '',
		},
		mode: 'onChange',
	});

	useEffect(() => {
		if (user?.email !== undefined) {
			reset({ email: user.email });
		}
	}, [user?.email, reset]);

	const onSave = async (data) => {
		const { error } = await authClient.changeEmail({
			newEmail: data.email,
		});

		if (error) {
			toast.error(formatErrorMessage(error, "Couldn't update your email address."));
			return;
		}

		toast.success('Email address updated. Check your new inbox to verify.');
		router.push('/verify-email');
	};

	return (
		<Card className="p-5 sm:p-7">
			<div className="mb-6">
				<CardHeader eyebrow="Account" title="Email Address" description="Manage the primary email address associated with this account." />
			</div>

			<form onSubmit={handleSubmit(onSave)} noValidate>
				<div className="space-y-4">
					<div>
						<label htmlFor="email" className={labelClass}>
							Email Address
						</label>

						<input
							id="email"
							type="email"
							placeholder="you@example.com"
							className={fieldClass(errors.email)}
							{...register('email', {
								required: 'Email address cannot be empty.',
								pattern: {
									value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
									message: 'Please enter a valid email address.',
								},
							})}
						/>

						{errors.email ? <p className="mt-1.5 text-[12px] text-red-400">{errors.email.message}</p> : <p className="mt-2 text-[12px] leading-relaxed text-secondary">Your email address is used for account security, sign-in, and receipt notifications.</p>}
					</div>

					<div className="flex justify-end pt-2">
						<button type="submit" disabled={isSubmitting} className="btn-primary">
							{isSubmitting ? 'Saving…' : 'Save Changes'}
						</button>
					</div>
				</div>
			</form>
		</Card>
	);
}

function PasswordCard() {
	const {
		register,
		handleSubmit,
		control,
		resetField,
		formState: { errors, isSubmitting },
	} = useForm({
		defaultValues: {
			currentPassword: '',
			newPassword: '',
			confirmPassword: '',
		},
		mode: 'onChange',
	});

	const newPassword = useWatch({ control, name: 'newPassword', defaultValue: '' });
	const { hasMinLength, hasNumber, hasUpperLower, hasSpecial, strengthBars } = evaluatePassword(newPassword);
	const passwordValidators = getPasswordValidators();

	const onUpdate = async (data) => {
		if (data.newPassword !== data.confirmPassword) {
			toast.error("New passwords don't match.");
			return;
		}

		const { error } = await authClient.changePassword({
			currentPassword: data.currentPassword,
			newPassword: data.newPassword,
			revokeOtherSessions: true,
		});

		if (error) {
			toast.error(formatErrorMessage(error, "Couldn't change your password."));
			return;
		}

		toast.success('Password updated successfully.');

		resetField('currentPassword');
		resetField('newPassword');
		resetField('confirmPassword');
	};

	return (
		<Card className="p-5 sm:p-7">
			<div className="mb-6">
				<CardHeader eyebrow="Security" title="Password" description="Ensure your account uses a resilient, high-entropy password." />
			</div>

			<form onSubmit={handleSubmit(onUpdate)} noValidate>
				<div className="space-y-5">
					<div>
						<label htmlFor="currentPassword" className={labelClass}>
							Current Password
						</label>

						<PasswordInput
							id="currentPassword"
							placeholder="••••••••••••"
							iconSize={15}
							hasError={errors.currentPassword}
							registration={register('currentPassword', {
								required: 'Please enter your current password.',
							})}
						/>

						{errors.currentPassword && <p className="mt-1.5 text-[12px] text-red-400">{errors.currentPassword.message}</p>}
					</div>

					<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
						<div>
							<label htmlFor="newPassword" className={labelClass}>
								New Password
							</label>

							<PasswordInput
								id="newPassword"
								placeholder="••••••••••••"
								iconSize={15}
								hasError={errors.newPassword}
								registration={register('newPassword', {
									required: 'Please enter a new password.',
									minLength: {
										value: PASSWORD_RULES.minLength,
										message: `Minimum ${PASSWORD_RULES.minLength} characters.`,
									},
									validate: passwordValidators,
								})}
							/>

							{errors.newPassword && <p className="mt-1.5 text-[12px] text-red-400">{errors.newPassword.message}</p>}

							<div className="mt-2.5 grid grid-cols-4 gap-1.5">
								{[0, 1, 2, 3].map((item) => (
									<div key={item} className={`h-1 rounded-full transition-all duration-500 ${item < strengthBars ? 'bg-tertiary' : 'bg-quaternary/40'}`} />
								))}
							</div>
						</div>

						<div>
							<label htmlFor="confirmPassword" className={labelClass}>
								Confirm New Password
							</label>

							<PasswordInput
								id="confirmPassword"
								placeholder="••••••••••••"
								iconSize={15}
								hasError={errors.confirmPassword}
								registration={register('confirmPassword', {
									required: 'Please confirm your new password.',
									validate: (value) => value === newPassword || 'New passwords do not match.',
								})}
							/>

							{errors.confirmPassword && <p className="mt-1.5 text-[12px] text-red-400">{errors.confirmPassword.message}</p>}
						</div>
					</div>

					<div className="w-full rounded-xl border border-quaternary/60 bg-quaternary/15 p-4">
						<p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">Password requirements</p>

						<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
							<PasswordRule valid={hasMinLength}>Minimum {PASSWORD_RULES.minLength} characters in length</PasswordRule>

							<PasswordRule valid={hasUpperLower}>At least one uppercase and lowercase letter</PasswordRule>

							<PasswordRule valid={hasNumber}>At least one number</PasswordRule>

							<PasswordRule valid={hasSpecial}>At least one special character</PasswordRule>
						</div>
					</div>

					<div className="flex justify-end pt-2">
						<button type="submit" disabled={isSubmitting} className="btn-primary">
							{isSubmitting ? 'Updating…' : 'Update Password'}
						</button>
					</div>
				</div>
			</form>
		</Card>
	);
}

function SessionCard() {
	const router = useRouter();

	const handleSignOut = async () => {
		const { error } = await signOut();

		if (error) {
			toast.error(error.message ?? "Couldn't sign out.");
			return;
		}

		toast.success('Signed out successfully.');
		router.push('/login');
	};

	return (
		<Card className="p-5 sm:p-7">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<CardHeader eyebrow="Session" title="Active Session" description="End your current session safely on this browser." />

				<button type="button" onClick={handleSignOut} className="btn-secondary flex shrink-0 items-center justify-center gap-2 hover:!border-tertiary/40 hover:!text-tertiary [&_svg]:hover:!text-tertiary">
					<LogOut size={14} />
					Sign Out
				</button>
			</div>
		</Card>
	);
}

function DeleteCard() {
	const router = useRouter();

	const {
		register,
		handleSubmit,
		control,
		formState: { errors, isSubmitting },
	} = useForm({
		defaultValues: {
			deleteConfirm: false,
			deletePassword: '',
		},
		mode: 'onChange',
	});

	const deleteConfirm = useWatch({ control, name: 'deleteConfirm', defaultValue: false });

	const onDelete = async (data) => {
		if (!data.deleteConfirm) {
			toast.error('Please confirm that you want to delete your account.');
			return;
		}

		if (!data.deletePassword) {
			toast.error('Please enter your password to continue.');
			return;
		}

		try {
			await deleteMe();
		} catch (err) {
			toast.error(formatErrorMessage(err, "Couldn't delete your account."));
			return;
		}

		await signOut();

		toast.success('Account deleted successfully.');
		router.push('/login');
	};

	return (
		<Card danger className="p-5 sm:p-7">
			<div className="mb-5 flex items-center gap-2">
				<AlertTriangle size={16} className="text-red-400" />

				<CardHeader eyebrow="Danger Zone" title="Delete Account" description="Permanently wipe your account and all associated data." />
			</div>

			<div className="rounded-xl border border-red-500/15 bg-red-500/5 p-4">
				<p className="text-[13px] font-semibold text-primary">Delete your account</p>

				<p className="mt-1 text-[12px] leading-relaxed text-secondary">This action is non-reversible. Once initiated, your profile cannot be recovered.</p>
			</div>

			<form onSubmit={handleSubmit(onDelete)}>
				<label className="mt-4 flex cursor-pointer items-start gap-2.5">
					<input type="checkbox" className="mt-0.5 h-4 w-4 cursor-pointer rounded border-quaternary bg-input-bg accent-red-500 transition-all duration-500 hover:border-tertiary/60" {...register('deleteConfirm')} />

					<span className="text-[12px] leading-relaxed text-secondary">I understand that deleting my account is irreversible and all my data will be permanently wiped.</span>
				</label>

				{deleteConfirm && (
					<div className="mt-4">
						<label htmlFor="deletePassword" className={labelClass}>
							Password
						</label>

						<PasswordInput
							id="deletePassword"
							placeholder="Enter your password"
							iconSize={15}
							hasError={errors.deletePassword}
							registration={register('deletePassword', {
								required: 'Password is required to delete your account.',
							})}
						/>

						{errors.deletePassword && <p className="mt-1.5 text-[12px] text-red-400">{errors.deletePassword.message}</p>}
					</div>
				)}

				<div className="mt-5">
					<button type="submit" disabled={!deleteConfirm || isSubmitting} className="flex h-10 items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/15 px-5 text-[13px] font-semibold text-red-400 transition-all duration-500 hover:bg-red-500/25 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30">
						<Trash2 size={14} />

						{isSubmitting ? 'Deleting…' : 'Delete Account'}
					</button>
				</div>
			</form>
		</Card>
	);
}

export default SettingsClient;
