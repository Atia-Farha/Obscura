'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { toast } from 'sonner';
import Container from './Container';
import { useSession } from '../../lib/auth-client';
import { useTier } from '../../lib/useTier';
import { createCheckoutSession } from '../../lib/subscriptions';
import { formatErrorMessage } from '../../lib/formatError';
import Spinner from '../ui/Spinner';

const plans = [
	{
		id: 'FREE',
		name: 'Free',
		price: '$0',
		period: 'Forever',
		maxShare: '250 MB',
		expiry: '12 hours',
		activeShares: '3',
		linkUses: 'Configurable*',
		popular: false,
		comingSoon: false,
		cta: 'Get started',
		href: '/signup',
	},
	{
		id: 'PRO',
		name: 'Pro',
		price: '$12',
		period: 'per month',
		maxShare: '2 GB',
		expiry: '7 days',
		activeShares: '25',
		linkUses: 'Configurable*',
		popular: true,
		comingSoon: false,
		cta: 'Choose Pro',
		href: '/dashboard/settings?tab=subscription',
	},
	{
		id: 'ULTRA',
		name: 'Ultra',
		price: '$29',
		period: 'per month',
		maxShare: '5 GB',
		expiry: '30 days',
		activeShares: '75',
		linkUses: 'Configurable*',
		popular: false,
		comingSoon: true,
		cta: 'Coming soon',
		href: null,
	},
];

const features = ['Client-side encryption', 'Temporary secure links', 'Account-free recipient access', 'Configurable expiry & usage limits', 'Dashboard & manual revocation'];

function PlanCta({ plan, isLoggedIn, currentTier, isLoading }) {
	const router = useRouter();
	const [loading, setLoading] = useState(false);

	const handleProUpgrade = async () => {
		if (!isLoggedIn) {
			router.push('/signup');
			return;
		}
		setLoading(true);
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
			setLoading(false);
		}
	};

	if (plan.comingSoon) {
		return (
			<button type="button" disabled className="mt-8 inline-flex h-12 w-full cursor-not-allowed items-center justify-center rounded-lg border border-quaternary/60 bg-quaternary/20 text-[13px] font-semibold font-bricolage text-secondary opacity-75">
				{plan.cta}
			</button>
		);
	}

	if (plan.id === 'PRO') {
		const isCurrent = isLoggedIn && currentTier === 'PRO';
		if (isCurrent) {
			return (
				<Link href="/dashboard/settings?tab=subscription" className="mt-8 inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-lg border border-quaternary/80 bg-quaternary/20 text-[13px] font-semibold font-bricolage text-primary transition-all duration-500 hover:border-tertiary/40 hover:bg-quaternary/40 hover:text-tertiary active:scale-[0.98]">
					Manage Subscription
					<ArrowUpRight size={15} strokeWidth={2} />
				</Link>
			);
		}

		return (
			<button type="button" onClick={handleProUpgrade} disabled={loading || isLoading} className="mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-tertiary text-[13px] font-semibold font-bricolage text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-500 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60">
				{loading ? <Spinner size="sm" /> : null}
				{loading ? 'Redirecting…' : plan.cta}
				{!loading && <ArrowUpRight size={15} strokeWidth={2} />}
			</button>
		);
	}

	return (
		<Link href={plan.href} className="mt-8 inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-lg border border-quaternary/80 bg-quaternary/20 text-[13px] font-semibold font-bricolage text-primary transition-all duration-500 hover:border-tertiary/40 hover:bg-quaternary/40 hover:text-tertiary active:scale-[0.98]">
			{plan.cta}
			<ArrowUpRight size={15} strokeWidth={2} />
		</Link>
	);
}

const PricingPart = () => {
	const { data: session } = useSession();
	const { tier, isLoading } = useTier();
	const isLoggedIn = !!session?.user;

	return (
		<section id="pricing" className="relative overflow-hidden bg-background">
			<Container>
				<div className="border-b border-quaternary/30 py-12 sm:py-16 lg:py-20">
					<div className="relative z-10 mx-auto max-w-[700px] text-center">
						<h2 className="font-bricolage text-[30px] font-bold leading-[1.1] tracking-[-1.2px] text-primary sm:text-[38px] lg:text-[46px]">
							Pick a plan that
							<span className="block text-tertiary">respects your privacy.</span>
						</h2>

						<p className="mx-auto mt-4 max-w-[580px] text-[14px] leading-6 text-secondary sm:text-[15px] sm:leading-7">Every plan includes the same client-side encryption, the same temporary-link controls, and the same account-free recipient flow. You only upgrade when you outgrow the limits.</p>
					</div>

					<div className="relative z-10 mt-10 grid gap-4 lg:mt-14 lg:grid-cols-3 lg:gap-5">
						{plans.map((plan) => {
							const isPopular = plan.popular;
							return (
								<div key={plan.name} className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-input-bg p-6 transition-all duration-500 sm:p-7 lg:p-8 ${isPopular ? 'border-tertiary/50 shadow-[0_0_45px_rgba(242,174,112,0.10)]' : 'border-quaternary/40 hover:border-quaternary/70'}`}>
									<div className={`pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full blur-[80px] ${isPopular ? 'bg-tertiary/15' : 'bg-tertiary/[0.04]'}`} />

									{isPopular && <span className="absolute right-5 top-5 rounded-full border border-tertiary/30 bg-tertiary/10 px-2.5 py-1 text-[8px] font-semibold uppercase tracking-[0.18em] text-tertiary/90">Popular Choice</span>}

									<div className="relative z-10 flex h-full flex-col">
										<p className="font-bricolage text-[13px] font-semibold uppercase tracking-[0.18em] text-secondary">{plan.name}</p>

										<div className="mt-4 flex items-end gap-1.5">
											<span className="font-bricolage text-[40px] font-bold leading-none tracking-[-1.5px] text-primary">{plan.price}</span>
											<span className="mb-1.5 text-[12px] text-secondary">{plan.period}</span>
										</div>

										<div className="my-6 h-px bg-quaternary/40" />

										<div className="space-y-3">
											<div className="flex items-center justify-between">
												<span className="text-[13px] text-secondary">Max share size</span>
												<span className="text-[13px] font-semibold text-primary">{plan.maxShare}</span>
											</div>
											<div className="flex items-center justify-between">
												<span className="text-[13px] text-secondary">Max expiry</span>
												<span className="text-[13px] font-semibold text-primary">{plan.expiry}</span>
											</div>
											<div className="flex items-center justify-between">
												<span className="text-[13px] text-secondary">Active shares</span>
												<span className="text-[13px] font-semibold text-primary">{plan.activeShares}</span>
											</div>
											<div className="flex items-center justify-between">
												<span className="text-[13px] text-secondary">Link uses</span>
												<span className="text-[13px] font-semibold text-primary">{plan.linkUses}</span>
											</div>
										</div>

										<div className="mt-6 space-y-2.5">
											{features.map((feature) => (
												<div key={feature} className="flex items-center gap-2.5">
													<span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-tertiary/10 text-tertiary">
														<Check size={11} strokeWidth={2.5} />
													</span>
													<span className="text-[13px] text-secondary">{feature}</span>
												</div>
											))}
										</div>

										<PlanCta plan={plan} isLoggedIn={isLoggedIn} currentTier={tier} isLoading={isLoading} />
									</div>
								</div>
							);
						})}
					</div>

					<div className="relative z-10 mt-6 flex flex-col items-center gap-3">
						<p className="text-center text-[12px] leading-5 text-secondary/80 sm:text-[13px]">* No upper limit on link uses at the plan level. You can still cap an individual share to a specific number of link uses.</p>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default PricingPart;
