'use client';

import { AlertTriangle, CreditCard, LogOut, Pencil, Trash2, User } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { authClient, signOut, useSession } from '../../lib/auth-client';
import { fieldClass, labelClass } from '../../lib/fieldClasses';
import { formatErrorMessage } from '../../lib/formatError';
import { PASSWORD_RULES, evaluatePassword, getPasswordValidators } from '../../lib/passwordStrength';
import { updateMe, deleteMe } from '../../lib/user';
import { useTier } from '../../lib/useTier';
import { Card, CardHeader } from '../ui/Card';
import PageLoader from '../ui/PageLoader';
import PasswordInput from '../ui/PasswordInput';
import PasswordRule from '../ui/PasswordRule';

const PLAN_META = {
	FREE: { title: 'Free Plan', price: '$0', period: 'Forever' },
	PRO: { title: 'Pro Plan', price: '$12', period: 'per month' },
	ULTRA: { title: 'Ultra Plan', price: '$29', period: 'per month', comingSoon: true },
};

function formatBytes(bytes) {
	if (!bytes && bytes !== 0) return '—';
	const gb = bytes / (1024 * 1024 * 1024);
	if (gb >= 1) return `${gb % 1 === 0 ? gb : gb.toFixed(1)} GB`;
	const mb = bytes / (1024 * 1024);
	return `${mb % 1 === 0 ? mb : mb.toFixed(0)} MB`;
}

function formatHours(hours) {
	if (!hours && hours !== 0) return '—';
	if (hours >= 24 * 7) return `${Math.round(hours / 24 / 7)} week${hours / 24 / 7 > 1 ? 's' : ''}`;
	if (hours >= 24) return `${Math.round(hours / 24)} day${hours / 24 > 1 ? 's' : ''}`;
	return `${hours} hour${hours !== 1 ? 's' : ''}`;
}

const SettingsClient = () => {
	const { data: session, isPending: sessionLoading, refetch: refetchSession } = useSession();
	const router = useRouter();
	const searchParams = useSearchParams();
	const activeTab = searchParams?.get('tab') === 'subscription' ? 'subscription' : 'general';

	const switchTab = (tab) => {
		router.replace(`/dashboard/settings?tab=${tab}`, { scroll: false });
	};

	if (sessionLoading) {
		return <PageLoader label="Loading settings…" />;
	}

	return (
		<div className="space-y-6">
			{/* Tab Switcher Navigation */}
			<div className="flex border-b border-quaternary/40">
				<button type="button" onClick={() => switchTab('general')} className={`flex items-center gap-2 border-b-2 px-5 py-3 text-[13px] font-semibold transition-all duration-300 font-bricolage ${activeTab === 'general' ? 'border-tertiary text-tertiary' : 'border-transparent text-secondary hover:text-primary'}`}>
					<User size={15} />
					General
				</button>
				<button type="button" onClick={() => switchTab('subscription')} className={`flex items-center gap-2 border-b-2 px-5 py-3 text-[13px] font-semibold transition-all duration-300 font-bricolage ${activeTab === 'subscription' ? 'border-tertiary text-tertiary' : 'border-transparent text-secondary hover:text-primary'}`}>
					<CreditCard size={15} />
					Subscription
				</button>
			</div>

			{/* General Tab View */}
			{activeTab === 'general' && (
				<div className="space-y-6">
					<NameCard user={session?.user} refetchSession={refetchSession} />
					<EmailCard user={session?.user} />
					<PasswordCard />
					<SessionCard />
					<DeleteCard />
				</div>
			)}

			{/* Subscription Tab View */}
			{activeTab === 'subscription' && <SubscriptionTab />}
		</div>
	);
};

function SubscriptionTab() {
	const { tier, maxShareSize, maxExpiryHours, maxActiveShares } = useTier();

	const handleCancelSubscription = () => {
		toast.info('Cancel subscription flow initiated. Backend payment gateway coming soon!');
	};

	const handleSwitchPlan = (planName) => {
		toast.info(`Switch plan flow initiated to ${planName}. Backend payment gateway coming soon!`);
	};

	const planList = Object.entries(PLAN_META).map(([name, meta]) => ({
		name,
		...meta,
	}));

	return (
		<div className="pt-2 space-y-6">
			{/* Available Tiers Overview */}
			<div className="grid gap-4 sm:grid-cols-3">
				{planList.map((p) => {
					const isCurrent = tier === p.name;
					return (
						<div key={p.name} className={`flex flex-col justify-between rounded-xl border p-5 transition-all duration-300 ${isCurrent ? 'border-tertiary/50 bg-tertiary/[0.04]' : 'border-quaternary/60 bg-quaternary/10 hover:border-quaternary'}`}>
							<div>
								<div className="flex items-center justify-between">
									<span className="font-bricolage text-[12px] font-bold uppercase tracking-wider text-secondary">{p.title}</span>
									{isCurrent && <span className="rounded-full bg-tertiary/20 px-2 py-0.5 text-[9px] font-bold tracking-wide text-tertiary">Active</span>}
								</div>

								<div className="mt-3 flex items-baseline gap-1.5">
									<span className="font-bricolage text-[28px] font-bold text-primary">{p.price}</span>
									<span className="text-[12px] text-secondary">{p.period}</span>
								</div>

								<div className="mt-5 space-y-2.5 text-[12px]">
									<div className="flex items-center justify-between border-b border-quaternary/30 pb-2">
										<span className="text-secondary">Share Size:</span>
										<span className="font-semibold text-primary">{isCurrent ? formatBytes(maxShareSize) : p.comingSoon ? '5 GB' : p.name === 'PRO' ? '2 GB' : '250 MB'}</span>
									</div>
									<div className="flex items-center justify-between border-b border-quaternary/30 pb-2">
										<span className="text-secondary">Max Expiry:</span>
										<span className="font-semibold text-primary">{isCurrent ? formatHours(maxExpiryHours) : p.comingSoon ? '30 days' : p.name === 'PRO' ? '7 days' : '12 hours'}</span>
									</div>
									<div className="flex items-center justify-between">
										<span className="text-secondary">Active Shares:</span>
										<span className="font-semibold text-primary">{isCurrent ? `${maxActiveShares} active` : p.comingSoon ? '75 active' : p.name === 'PRO' ? '25 active' : '3 active'}</span>
									</div>
								</div>
							</div>

							<div className="mt-6 border-t border-quaternary/30 pt-4 flex flex-col gap-2">
								{isCurrent ? (
									p.name !== 'FREE' ? (
										<button type="button" onClick={handleCancelSubscription} className="w-full rounded-lg border border-red-500/30 bg-red-500/10 py-2 text-[13px] font-semibold text-red-400 hover:bg-red-500/20 transition-all duration-300">
											Cancel Subscription
										</button>
									) : (
										<button type="button" disabled className="w-full rounded-lg border border-quaternary/50 bg-quaternary/20 py-2.5 text-[13px] font-semibold text-secondary cursor-not-allowed opacity-75">
											Current Plan
										</button>
									)
								) : p.comingSoon ? (
									<button type="button" disabled className="w-full rounded-lg border border-quaternary/50 bg-quaternary/20 py-2.5 text-[13px] font-semibold text-secondary cursor-not-allowed opacity-75">
										Coming Soon
									</button>
								) : (
									<button type="button" onClick={() => handleSwitchPlan(p.name)} className="btn-primary w-full justify-center">
										{tier === 'FREE' ? `Upgrade to ${p.name}` : `Switch to ${p.name}`}
									</button>
								)}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}

function NameCard({ user, refetchSession }) {
	const [isEditing, setIsEditing] = useState(false);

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
		setIsEditing(false);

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

						<div className="flex items-stretch gap-0">
							<input
								id="fullName"
								type="text"
								placeholder="Your full name"
								disabled={!isEditing}
								className={fieldClass(errors.fullName) + (isEditing ? '' : ' rounded-r-none border-r-0 cursor-not-allowed opacity-70')}
								{...register('fullName', {
									required: 'Full name cannot be empty.',
									minLength: {
										value: 2,
										message: 'Name must be at least 2 characters.',
									},
								})}
							/>

							{!isEditing && (
								<button type="button" onClick={() => setIsEditing(true)} title="Edit name" aria-label="Edit name" className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-lg rounded-l-none border border-quaternary bg-quaternary/30 text-secondary transition-all duration-500 hover:border-tertiary/40 hover:bg-quaternary/60 hover:text-tertiary">
									<Pencil size={13} />
								</button>
							)}
						</div>

						{errors.fullName ? <p className="mt-1.5 text-[12px] text-red-400">{errors.fullName.message}</p> : <p className="mt-2 text-[12px] leading-relaxed text-secondary">Your name will be visible to collaborators and included on generated receipts and audit logs.</p>}
					</div>

					{isEditing && (
						<div className="flex justify-end gap-2 pt-2">
							<button
								type="button"
								onClick={() => {
									reset({ fullName: user?.name ?? '' });
									setIsEditing(false);
								}}
								disabled={isSubmitting}
								className="btn-secondary hover:!border-tertiary/40 hover:!text-tertiary [&_svg]:hover:!text-tertiary">
								Cancel
							</button>
							<button type="submit" disabled={isSubmitting} className="btn-primary">
								{isSubmitting ? 'Saving…' : 'Save Changes'}
							</button>
						</div>
					)}
				</div>
			</form>
		</Card>
	);
}

function EmailCard({ user }) {
	const router = useRouter();
	const [isEditing, setIsEditing] = useState(false);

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
		setIsEditing(false);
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

						<div className="flex items-stretch gap-0">
							<input
								id="email"
								type="email"
								placeholder="you@example.com"
								disabled={!isEditing}
								className={fieldClass(errors.email) + (isEditing ? '' : ' rounded-r-none border-r-0 cursor-not-allowed opacity-70')}
								{...register('email', {
									required: 'Email address cannot be empty.',
									pattern: {
										value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
										message: 'Please enter a valid email address.',
									},
								})}
							/>

							{!isEditing && (
								<button type="button" onClick={() => setIsEditing(true)} title="Edit email" aria-label="Edit email" className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-lg rounded-l-none border border-quaternary bg-quaternary/30 text-secondary transition-all duration-500 hover:border-tertiary/40 hover:bg-quaternary/60 hover:text-tertiary">
									<Pencil size={13} />
								</button>
							)}
						</div>

						{errors.email ? <p className="mt-1.5 text-[12px] text-red-400">{errors.email.message}</p> : <p className="mt-2 text-[12px] leading-relaxed text-secondary">Your email address is used for account security, sign-in, and receipt notifications.</p>}
					</div>

					{isEditing && (
						<div className="flex justify-end gap-2 pt-2">
							<button
								type="button"
								onClick={() => {
									reset({ email: user?.email ?? '' });
									setIsEditing(false);
								}}
								disabled={isSubmitting}
								className="btn-secondary hover:!border-tertiary/40 hover:!text-tertiary [&_svg]:hover:!text-tertiary">
								Cancel
							</button>
							<button type="submit" disabled={isSubmitting} className="btn-primary">
								{isSubmitting ? 'Saving…' : 'Save Changes'}
							</button>
						</div>
					)}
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

		window.sessionStorage.setItem('obscura:signing-out', '1');
		router.replace('/login');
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
		window.sessionStorage.setItem('obscura:signing-out', '1');
		router.replace('/login');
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
