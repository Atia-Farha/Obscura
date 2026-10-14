'use client';

import { AlertTriangle, CreditCard, LogOut, Pencil, Sparkles, Trash2, User } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { authClient, useSession } from '../../lib/auth-client';
import { fieldClass, labelClass } from '../../lib/fieldClasses';
import { formatBytesCompact, formatHours } from '../../lib/format';
import { formatErrorMessage } from '../../lib/formatError';
import { PASSWORD_RULES, evaluatePassword, getPasswordValidators } from '../../lib/passwordStrength';
import { performSignOut } from '../../lib/signOut';
import { useEditableField } from '../../lib/useEditableField';
import { updateMe, deleteMe } from '../../lib/user';
import { useTier } from '../../lib/useTier';
import { createCheckoutSession, createPortalSession, toggleAutoRenewal } from '../../lib/subscriptions';
import { Card, CardHeader } from '../ui/Card';
import PageLoader from '../ui/PageLoader';
import PasswordInput from '../ui/PasswordInput';
import PasswordRule from '../ui/PasswordRule';
import Spinner from '../ui/Spinner';

const PLAN_TABLE = [
	{
		id: 'FREE',
		name: 'Free',
		price: '$0',
		period: 'forever',
		share: '250 MB',
		expiry: '12 hours',
		active: '3 shares',
		comingSoon: false,
	},
	{
		id: 'PRO',
		name: 'Pro',
		price: '$12',
		period: '/ month',
		share: '2 GB',
		expiry: '7 days',
		active: '25 shares',
		comingSoon: false,
		featured: true,
	},
	{
		id: 'ULTRA',
		name: 'Ultra',
		price: '$29',
		period: '/ month',
		share: '5 GB',
		expiry: '30 days',
		active: '75 shares',
		comingSoon: true,
	},
];

const SettingsClient = () => {
	const { data: session, isPending: sessionLoading, refetch: refetchSession } = useSession();
	const router = useRouter();
	const searchParams = useSearchParams();
	const activeTab = searchParams?.get('tab') === 'subscription' ? 'subscription' : 'general';

	useEffect(() => {
		if (searchParams?.get('emailChanged') === 'true') {
			toast.success('Your email address has been successfully verified and updated!');
			refetchSession?.();
			router.replace('/dashboard/settings', { scroll: false });
		}
	}, [searchParams, refetchSession, router]);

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
				<button type="button" onClick={() => switchTab('general')} className={`flex items-center gap-2 border-b-2 px-5 py-3 text-[13px] font-semibold transition-all duration-500 font-bricolage ${activeTab === 'general' ? 'border-tertiary text-tertiary' : 'border-transparent text-secondary hover:text-primary'}`}>
					<User size={15} />
					General
				</button>
				<button type="button" onClick={() => switchTab('subscription')} className={`flex items-center gap-2 border-b-2 px-5 py-3 text-[13px] font-semibold transition-all duration-500 font-bricolage ${activeTab === 'subscription' ? 'border-tertiary text-tertiary' : 'border-transparent text-secondary hover:text-primary'}`}>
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
	const { tier, isPro, maxShareSize, maxExpiryHours, maxActiveShares, expiresAt, cancelAtPeriodEnd, refetch } = useTier();
	const [checkoutLoading, setCheckoutLoading] = useState(false);
	const [portalLoading, setPortalLoading] = useState(false);
	const [toggleLoading, setToggleLoading] = useState(false);

	const handleUpgrade = async () => {
		setCheckoutLoading(true);
		try {
			const result = await createCheckoutSession();
			if (result?.url) {
				window.open(result.url, '_blank', 'noopener,noreferrer');
			} else {
				toast.error('Could not start checkout. Please try again.');
			}
		} catch (err) {
			toast.error(formatErrorMessage(err, 'Could not start checkout. Please try again.'));
		} finally {
			setCheckoutLoading(false);
		}
	};

	const handleManageBilling = async () => {
		setPortalLoading(true);
		try {
			const result = await createPortalSession();
			if (result?.url) {
				window.open(result.url, '_blank', 'noopener,noreferrer');
			} else {
				toast.error('Could not open billing portal. Please try again.');
			}
		} catch (err) {
			toast.error(formatErrorMessage(err, 'Could not open billing portal. Please try again.'));
		} finally {
			setPortalLoading(false);
		}
	};

	const handleToggleRenewal = async (cancel) => {
		setToggleLoading(true);
		try {
			await toggleAutoRenewal(cancel);
			await refetch();
			if (cancel) {
				toast.success('Auto-renewal turned off. Your Pro plan will remain active until the end of the billing period.');
			} else {
				toast.success('Auto-renewal resumed. Your Pro subscription will automatically renew.');
			}
		} catch (err) {
			toast.error(formatErrorMessage(err, 'Failed to update auto-renewal. Please try again.'));
		} finally {
			setToggleLoading(false);
		}
	};

	const currentPlan = PLAN_TABLE.find((p) => p.id === tier) ?? PLAN_TABLE[0];
	const periodEndDate = expiresAt ? new Date(expiresAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : null;

	return (
		<div className="space-y-6">
			{/* Current subscription */}
			<Card className="p-6 sm:p-7">
				<div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
					<div className="space-y-1">
						<span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-tertiary/80">Current Plan</span>
						<div className="flex items-baseline gap-2">
							<h2 className="font-bricolage text-[22px] font-semibold tracking-tight text-primary">{currentPlan.name}</h2>
							<span className="font-bricolage text-[15px] text-secondary">
								{currentPlan.price}
								<span className="text-[12px] text-secondary/80"> {currentPlan.period}</span>
							</span>
						</div>
						<p className="text-[12.5px] text-secondary">
							{isPro && periodEndDate && (
								cancelAtPeriodEnd ? (
									<span className="font-medium text-amber-400">
										Expires on {periodEndDate} (Auto-renewal is off)
									</span>
								) : (
									<>
										Renews on <span className="font-medium text-primary">{periodEndDate}</span>.
									</>
								)
							)}
							{!isPro && 'Free forever. Upgrade anytime for higher limits.'}
						</p>
					</div>

					<div className="flex shrink-0 flex-wrap items-center gap-2">
						{isPro ? (
							<>
								<button type="button" onClick={handleManageBilling} disabled={portalLoading || toggleLoading} className="btn-secondary flex items-center gap-2">
									{portalLoading ? <Spinner size="sm" /> : <CreditCard size={14} />}
									{portalLoading ? 'Opening…' : 'Manage Billing'}
								</button>
								{cancelAtPeriodEnd ? (
									<button
										type="button"
										onClick={() => handleToggleRenewal(false)}
										disabled={portalLoading || toggleLoading}
										className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-[12.5px] font-medium text-emerald-400 transition-all duration-500 hover:bg-emerald-500/20 active:scale-[0.98] disabled:opacity-50"
									>
										{toggleLoading ? <Spinner size="sm" /> : null}
										{toggleLoading ? 'Resuming…' : 'Resume Renewal'}
									</button>
								) : (
									<button
										type="button"
										onClick={() => handleToggleRenewal(true)}
										disabled={portalLoading || toggleLoading}
										className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-[12.5px] font-medium text-red-400 transition-all duration-500 hover:bg-red-500/20 active:scale-[0.98] disabled:opacity-50"
									>
										{toggleLoading ? <Spinner size="sm" /> : null}
										{toggleLoading ? 'Updating…' : 'Turn Off Renewal'}
									</button>
								)}
							</>
						) : (
							<button type="button" onClick={handleUpgrade} disabled={checkoutLoading} className="btn-primary flex items-center gap-2">
								{checkoutLoading ? <Spinner size="sm" /> : <Sparkles size={14} />}
								{checkoutLoading ? 'Redirecting…' : 'Upgrade to Pro'}
							</button>
						)}
					</div>
				</div>

				{/* Inline usage limits for current plan */}
				<div className="mt-6 grid grid-cols-3 divide-x divide-quaternary/40 rounded-lg border border-quaternary/40 bg-background/30">
					<div className="px-4 py-3">
						<p className="text-[11px] font-medium uppercase tracking-wider text-secondary">Max share size</p>
						<p className="mt-1 font-bricolage text-[15px] font-semibold tabular-nums text-primary">{formatBytesCompact(maxShareSize)}</p>
					</div>
					<div className="px-4 py-3">
						<p className="text-[11px] font-medium uppercase tracking-wider text-secondary">Max expiry</p>
						<p className="mt-1 font-bricolage text-[15px] font-semibold tabular-nums text-primary">{formatHours(maxExpiryHours)}</p>
					</div>
					<div className="px-4 py-3">
						<p className="text-[11px] font-medium uppercase tracking-wider text-secondary">Active shares</p>
						<p className="mt-1 font-bricolage text-[15px] font-semibold tabular-nums text-primary">{maxActiveShares}</p>
					</div>
				</div>
			</Card>

			{/* Plan cards */}
			<div className="grid gap-4 sm:grid-cols-3">
				{PLAN_TABLE.map((plan) => {
					const isCurrent = plan.id === tier;
					return (
						<div key={plan.id} className={`flex flex-col justify-between rounded-xl border p-5 transition-all duration-500 ${isCurrent ? 'border-tertiary/50 bg-tertiary/[0.04]' : 'border-quaternary/60 bg-quaternary/10 hover:border-quaternary'}`}>
							<div>
								<div className="flex items-center justify-between">
									<span className="font-bricolage text-[12px] font-bold uppercase tracking-wider text-secondary">{plan.name} Plan</span>
									{isCurrent && <span className="rounded-full bg-tertiary/20 px-2 py-0.5 text-[9px] font-bold tracking-wide text-tertiary">Active</span>}
									{plan.comingSoon && !isCurrent && <span className="rounded-full bg-quaternary/40 px-2 py-0.5 text-[9px] font-bold tracking-wide text-secondary">Soon</span>}
								</div>

								<div className="mt-3 flex items-baseline gap-1.5">
									<span className="font-bricolage text-[28px] font-bold text-primary">{plan.price}</span>
									<span className="text-[12px] text-secondary">{plan.period}</span>
								</div>

								<div className="mt-5 space-y-2.5 text-[12px]">
									<div className="flex items-center justify-between border-b border-quaternary/30 pb-2">
										<span className="text-secondary">Share Size:</span>
										<span className="font-semibold text-primary">{plan.share}</span>
									</div>
									<div className="flex items-center justify-between border-b border-quaternary/30 pb-2">
										<span className="text-secondary">Max Expiry:</span>
										<span className="font-semibold text-primary">{plan.expiry}</span>
									</div>
									<div className="flex items-center justify-between">
										<span className="text-secondary">Active Shares:</span>
										<span className="font-semibold text-primary">{plan.active}</span>
									</div>
								</div>
							</div>

							<div className="mt-6 border-t border-quaternary/30 pt-4">
								{isCurrent ? (
									<button type="button" disabled className="w-full rounded-lg border border-quaternary/50 bg-quaternary/20 py-2.5 text-[13px] font-semibold text-secondary cursor-not-allowed opacity-75">
										Current Plan
									</button>
								) : plan.comingSoon ? (
									<button type="button" disabled className="w-full rounded-lg border border-quaternary/50 bg-quaternary/20 py-2.5 text-[13px] font-semibold text-secondary cursor-not-allowed opacity-75">
										Coming Soon
									</button>
								) : plan.id === 'PRO' ? (
									<button type="button" onClick={handleUpgrade} disabled={checkoutLoading} className="btn-primary w-full justify-center flex items-center gap-1.5 disabled:opacity-50">
										{checkoutLoading ? <Spinner size="sm" /> : null}
										{checkoutLoading ? 'Redirecting…' : tier === 'FREE' ? 'Upgrade to PRO' : 'Switch to PRO'}
									</button>
								) : null}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}

function NameCard({ user, refetchSession }) {
	const { register, errors, isSubmitting, isEditing, start, cancel, submit } = useEditableField({
		defaultValues: { fullName: user?.name ?? '' },
		resetKey: user?.name,
		onSubmit: async (data) => {
			try {
				await updateMe({ name: data.fullName });
			} catch (err) {
				toast.error(formatErrorMessage(err, 'Couldn’t update your name.'));
				return false;
			}

			toast.success('Personal information updated.');
			await refetchSession?.();
		},
	});

	return (
		<Card className="p-5 sm:p-7">
			<div className="mb-6">
				<CardHeader eyebrow="Profile" title="Personal Information" description="Update your display name and how you identify across the platform." />
			</div>

			<form onSubmit={submit} noValidate>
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
								maxLength={100}
								disabled={!isEditing}
								className={fieldClass(errors.fullName) + (isEditing ? '' : ' rounded-r-none border-r-0 cursor-not-allowed opacity-70')}
								{...register('fullName', {
									required: 'Full name cannot be empty.',
									minLength: {
										value: 2,
										message: 'Name must be at least 2 characters.',
									},
									maxLength: {
										value: 100,
										message: 'Name must be 100 characters or fewer.',
									},
								})}
							/>

							{!isEditing && (
								<button type="button" onClick={start} title="Edit name" aria-label="Edit name" className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-lg rounded-l-none border border-quaternary bg-quaternary/30 text-secondary transition-all duration-500 hover:border-tertiary/40 hover:bg-quaternary/60 hover:text-tertiary">
									<Pencil size={13} />
								</button>
							)}
						</div>

						{errors.fullName ? <p className="mt-1.5 text-[12px] text-red-400">{errors.fullName.message}</p> : <p className="mt-2 text-[12px] leading-relaxed text-secondary">Your name will be visible to collaborators and included on generated receipts and audit logs.</p>}
					</div>

					{isEditing && (
						<div className="flex justify-end gap-2 pt-2">
							<button type="button" onClick={cancel} disabled={isSubmitting} className="btn-secondary hover:!border-tertiary/40 hover:!text-tertiary [&_svg]:hover:!text-tertiary">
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
	const [pendingEmail, setPendingEmail] = useState('');

	const { register, errors, isSubmitting, isEditing, start, cancel, submit } = useEditableField({
		defaultValues: { email: user?.email ?? '' },
		resetKey: user?.email,
		onSubmit: async (data) => {
			const targetEmail = data.email?.trim();
			if (targetEmail?.toLowerCase() === user?.email?.toLowerCase()) {
				cancel();
				return false;
			}

			const { error } = await authClient.changeEmail({
				newEmail: targetEmail,
				callbackURL: '/dashboard/settings?emailChanged=true',
			});

			if (error) {
				toast.error(formatErrorMessage(error, 'Couldn’t update your email address.'));
				return false;
			}

			setPendingEmail(targetEmail);
			cancel();
			toast.success('Verification link sent to your new email. Please check your inbox.');
		},
	});

	return (
		<Card className="p-5 sm:p-7">
			<div className="mb-6">
				<CardHeader eyebrow="Account" title="Email Address" description="Manage the primary email address associated with this account." />
			</div>

			<form onSubmit={submit} noValidate>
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
								<button type="button" onClick={start} title="Edit email" aria-label="Edit email" className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-lg rounded-l-none border border-quaternary bg-quaternary/30 text-secondary transition-all duration-500 hover:border-tertiary/40 hover:bg-quaternary/60 hover:text-tertiary">
									<Pencil size={13} />
								</button>
							)}
						</div>

						{pendingEmail && (
							<div className="mt-2.5 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-300">
								Verification pending for <strong>{pendingEmail}</strong>. Please check that inbox to confirm.
							</div>
						)}

						{errors.email ? <p className="mt-1.5 text-[12px] text-red-400">{errors.email.message}</p> : <p className="mt-2 text-[12px] leading-relaxed text-secondary">Your email address is used for account security, sign-in, and receipt notifications.</p>}
					</div>

					{isEditing && (
						<div className="flex justify-end gap-2 pt-2">
							<button type="button" onClick={cancel} disabled={isSubmitting} className="btn-secondary hover:!border-tertiary/40 hover:!text-tertiary [&_svg]:hover:!text-tertiary">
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
			toast.error('New passwords don’t match.');
			return;
		}

		const { error } = await authClient.changePassword({
			currentPassword: data.currentPassword,
			newPassword: data.newPassword,
			revokeOtherSessions: true,
		});

		if (error) {
			toast.error(formatErrorMessage(error, 'Couldn’t change your password.'));
			return;
		}

		toast.success('Password updated.');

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
		const { error } = await performSignOut();

		if (error) {
			toast.error(formatErrorMessage(error, 'Couldn’t sign out.'));
			return;
		}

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
			await deleteMe({ password: data.deletePassword });
		} catch (err) {
			toast.error(formatErrorMessage(err, 'Couldn’t delete your account.'));
			return;
		}

		await performSignOut();

		toast.success('Account deleted.');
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
