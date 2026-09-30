'use client';

import { AlertTriangle, LogOut, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { FormProvider, useForm, useFormContext } from 'react-hook-form';
import { toast } from 'sonner';

import { fieldClass, labelClass } from '../../lib/fieldClasses';
import { Card, CardHeader } from '../ui/Card';
import PasswordInput from '../ui/PasswordInput';

import {
	authClient,
	signOut,
	useSession,
} from '../../lib/auth-client';

const SettingsClient = () => {
	const router = useRouter();
	const { data: session, isPending: sessionLoading } = useSession();

	const methods = useForm({
		defaultValues: {
			fullName: '',
			email: '',
			currentPassword: '',
			newPassword: '',
			confirmPassword: '',
			deleteConfirm: false,
			deletePassword: '',
		},
		mode: 'onChange',
	});

	const { reset } = methods;

	// Load the real Better Auth user into the form
	useEffect(() => {
		if (session?.user) {
			reset({
				fullName: session.user.name ?? '',
				email: session.user.email ?? '',
				currentPassword: '',
				newPassword: '',
				confirmPassword: '',
				deleteConfirm: false,
				deletePassword: '',
			});
		}
	}, [session, reset]);

	if (sessionLoading) {
		return (
			<div className="flex min-h-[300px] items-center justify-center text-sm text-secondary">
				Loading settings…
			</div>
		);
	}

	return (
		<FormProvider {...methods}>
			<div className="space-y-6">
				<NameCard />
				<EmailCard />
				<PasswordCard />
				<SessionCard />
				<DeleteCard />
			</div>
		</FormProvider>
	);
};

function NameCard() {
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useFormContext();

	const onSave = async (data) => {
		const { error } = await authClient.updateUser({
			name: data.fullName,
		});

		if (error) {
			toast.error(
				error.message ?? "Couldn't update your name."
			);
			return;
		}

		toast.success('Personal information updated.');
	};

	return (
		<Card className="p-5 sm:p-7">
			<div className="mb-6">
				<CardHeader
					eyebrow="Profile"
					title="Personal Information"
					description="Update your display name and how you identify across the platform."
				/>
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
									message:
										'Name must be at least 2 characters.',
								},
							})}
						/>

						{errors.fullName ? (
							<p className="mt-1.5 text-[12px] text-red-400">
								{errors.fullName.message}
							</p>
						) : (
							<p className="mt-2 text-[12px] leading-relaxed text-secondary">
								Your name will be visible to collaborators and
								included on generated receipts and audit logs.
							</p>
						)}
					</div>

					<div className="flex justify-end pt-2">
						<button
							type="submit"
							disabled={isSubmitting}
							className="h-10 rounded-lg bg-tertiary px-5 text-[13px] font-semibold text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-200 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
						>
							{isSubmitting ? 'Saving…' : 'Save Changes'}
						</button>
					</div>
				</div>
			</form>
		</Card>
	);
}

function EmailCard() {
	const {
		register,
		handleSubmit,
		getValues,
		formState: { errors, isSubmitting },
	} = useFormContext();

	const onSave = async (data) => {
		const currentEmail = getValues('email');

		if (!currentEmail) {
			toast.error('Email address cannot be empty.');
			return;
		}

		const { error } = await authClient.changeEmail({
			newEmail: data.email,
		});

		if (error) {
			toast.error(
				error.message ?? "Couldn't update your email address."
			);
			return;
		}

		toast.success('Email address updated.');
	};

	return (
		<Card className="p-5 sm:p-7">
			<div className="mb-6">
				<CardHeader
					eyebrow="Account"
					title="Email Address"
					description="Manage the primary email address associated with this account."
				/>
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
								required:
									'Email address cannot be empty.',
								pattern: {
									value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
									message:
										'Please enter a valid email address.',
								},
							})}
						/>

						{errors.email ? (
							<p className="mt-1.5 text-[12px] text-red-400">
								{errors.email.message}
							</p>
						) : (
							<p className="mt-2 text-[12px] leading-relaxed text-secondary">
								Your email address is used for account
								security, sign-in, and receipt notifications.
							</p>
						)}
					</div>

					<div className="flex justify-end pt-2">
						<button
							type="submit"
							disabled={isSubmitting}
							className="h-10 rounded-lg bg-tertiary px-5 text-[13px] font-semibold text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-200 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
						>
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
		watch,
		resetField,
		formState: { errors, isSubmitting },
	} = useFormContext();

	const newPassword = watch('newPassword') ?? '';

	const hasMinLength = newPassword.length >= 8;
	const hasUpperLower =
		/[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword);
	const hasNumber = /\d/.test(newPassword);
	const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);

	const strength = [
		hasMinLength,
		hasUpperLower,
		hasNumber,
		hasSpecial,
	].filter(Boolean).length;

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
			toast.error(
				error.message ?? "Couldn't change your password."
			);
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
				<CardHeader
					eyebrow="Security"
					title="Password"
					description="Ensure your account uses a resilient, high-entropy password."
				/>
			</div>

			<form onSubmit={handleSubmit(onUpdate)} noValidate>
				<div className="space-y-5">
					<div>
						<label
							htmlFor="currentPassword"
							className={labelClass}
						>
							Current Password
						</label>

						<PasswordInput
							id="currentPassword"
							placeholder="••••••••••••"
							iconSize={15}
							hasError={errors.currentPassword}
							registration={register('currentPassword', {
								required:
									'Please enter your current password.',
							})}
						/>

						{errors.currentPassword && (
							<p className="mt-1.5 text-[12px] text-red-400">
								{errors.currentPassword.message}
							</p>
						)}
					</div>

					<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
						<div>
							<label
								htmlFor="newPassword"
								className={labelClass}
							>
								New Password
							</label>

							<PasswordInput
								id="newPassword"
								placeholder="••••••••••••"
								iconSize={15}
								hasError={errors.newPassword}
								registration={register('newPassword', {
									required:
										'Please enter a new password.',
									validate: {
										hasMinLength: (v) =>
											v.length >= 8 ||
											'Minimum 8 characters.',
										hasUpperLower: (v) =>
											(/[a-z]/.test(v) &&
												/[A-Z]/.test(v)) ||
											'Requires upper and lower case letters.',
										hasNumber: (v) =>
											/\d/.test(v) ||
											'Requires at least one number.',
										hasSpecial: (v) =>
											/[^A-Za-z0-9]/.test(v) ||
											'Requires at least one special character.',
									},
								})}
							/>

							{errors.newPassword && (
								<p className="mt-1.5 text-[12px] text-red-400">
									{errors.newPassword.message}
								</p>
							)}

							<div className="mt-2.5 grid grid-cols-4 gap-1.5">
								{[1, 2, 3, 4].map((item) => (
									<div
										key={item}
										className={`h-1 rounded-full transition-all duration-300 ${
											item <= strength
												? 'bg-tertiary'
												: 'bg-quaternary/40'
										}`}
									/>
								))}
							</div>
						</div>

						<div>
							<label
								htmlFor="confirmPassword"
								className={labelClass}
							>
								Confirm New Password
							</label>

							<PasswordInput
								id="confirmPassword"
								placeholder="••••••••••••"
								iconSize={15}
								hasError={errors.confirmPassword}
								registration={register('confirmPassword', {
									required:
										'Please confirm your new password.',
									validate: (value) =>
										value === newPassword ||
										'New passwords do not match.',
								})}
							/>

							{errors.confirmPassword && (
								<p className="mt-1.5 text-[12px] text-red-400">
									{errors.confirmPassword.message}
								</p>
							)}
						</div>
					</div>

					<div className="w-full rounded-xl border border-quaternary/60 bg-quaternary/15 p-4">
						<p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
							Password requirements
						</p>

						<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
							<Requirement valid={hasMinLength}>
								Minimum 8 characters in length
							</Requirement>

							<Requirement valid={hasUpperLower}>
								At least one uppercase and lowercase letter
							</Requirement>

							<Requirement valid={hasNumber}>
								At least one number
							</Requirement>

							<Requirement valid={hasSpecial}>
								At least one special character (@#$%^&*)
							</Requirement>
						</div>
					</div>

					<div className="flex justify-end pt-2">
						<button
							type="submit"
							disabled={isSubmitting}
							className="h-10 rounded-lg bg-tertiary px-5 text-[13px] font-semibold text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-200 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
						>
							{isSubmitting
								? 'Updating…'
								: 'Update Password'}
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
			toast.error(
				error.message ?? "Couldn't sign out."
			);
			return;
		}

		toast.success('Signed out successfully.');
		router.push('/login');
	};

	return (
		<Card className="p-5 sm:p-7">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<CardHeader
					eyebrow="Session"
					title="Active Session"
					description="End your current session safely on this browser."
				/>

				<button
					type="button"
					onClick={handleSignOut}
					className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-quaternary bg-quaternary/30 px-4 text-[13px] font-medium text-primary transition-colors hover:bg-quaternary/60"
				>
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
		watch,
		formState: { errors, isSubmitting },
	} = useFormContext();

	const deleteConfirm = watch('deleteConfirm');

	const onDelete = async (data) => {
		if (!data.deleteConfirm) {
			toast.error(
				'Please confirm that you want to delete your account.'
			);
			return;
		}

		if (!data.deletePassword) {
			toast.error('Please enter your password to continue.');
			return;
		}

		const { error } = await authClient.deleteUser({
			password: data.deletePassword,
		});

		if (error) {
			toast.error(
				error.message ?? "Couldn't delete your account."
			);
			return;
		}

		toast.success('Account deleted successfully.');
		router.push('/login');
	};

	return (
		<Card danger className="p-5 sm:p-7">
			<div className="mb-5 flex items-center gap-2">
				<AlertTriangle size={16} className="text-red-400" />

				<CardHeader
					eyebrow="Danger Zone"
					title="Delete Account"
					description="Permanently wipe your account and all associated data."
				/>
			</div>

			<div className="rounded-xl border border-red-500/15 bg-red-500/5 p-4">
				<p className="text-[13px] font-semibold text-primary">
					Delete your account
				</p>

				<p className="mt-1 text-[12px] leading-relaxed text-secondary">
					This action is non-reversible. Once initiated, your
					profile cannot be recovered.
				</p>
			</div>

			<form onSubmit={handleSubmit(onDelete)}>
				<label className="mt-4 flex cursor-pointer items-start gap-2.5">
					<input
						type="checkbox"
						className="mt-0.5 h-4 w-4 rounded border-quaternary bg-[#1d1b2c] accent-red-500"
						{...register('deleteConfirm')}
					/>

					<span className="text-[12px] leading-relaxed text-secondary">
						I understand that deleting my account is irreversible
						and all my data will be permanently wiped.
					</span>
				</label>

				{deleteConfirm && (
					<div className="mt-4">
						<label
							htmlFor="deletePassword"
							className={labelClass}
						>
							Password
						</label>

						<PasswordInput
							id="deletePassword"
							placeholder="Enter your password"
							iconSize={15}
							hasError={errors.deletePassword}
							registration={register('deletePassword', {
								required:
									'Password is required to delete your account.',
							})}
						/>

						{errors.deletePassword && (
							<p className="mt-1.5 text-[12px] text-red-400">
								{errors.deletePassword.message}
							</p>
						)}
					</div>
				)}

				<div className="mt-5">
					<button
						type="submit"
						disabled={!deleteConfirm || isSubmitting}
						className="flex h-10 items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/15 px-5 text-[13px] font-semibold text-red-400 transition-all hover:bg-red-500/25 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30"
					>
						<Trash2 size={14} />

						{isSubmitting
							? 'Deleting…'
							: 'Delete Account'}
					</button>
				</div>
			</form>
		</Card>
	);
}

function Requirement({ valid, children }) {
	return (
		<div className="flex items-center gap-2">
			<span
				className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] transition ${
					valid
						? 'border-tertiary bg-tertiary font-bold text-background'
						: 'border-quaternary/70 text-transparent'
				}`}
			>
				✓
			</span>

			<span
				className={`text-[12px] transition ${
					valid
						? 'font-medium text-primary'
						: 'text-secondary'
				}`}
			>
				{children}
			</span>
		</div>
	);
}

export default SettingsClient;