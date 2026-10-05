'use client';

import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import Container from './Container';

const plans = [
	{
		name: 'FREE',
		price: '$0',
		maxShare: '250 MB',
		expiry: '12 hours',
		activeShares: '3',
		popular: false,
	},
	{
		name: 'PRO',
		price: '$12',
		maxShare: '2 GB',
		expiry: '7 days',
		activeShares: '25',
		popular: true,
	},
	{
		name: 'ULTRA',
		price: '$29',
		maxShare: '5 GB',
		expiry: '30 days',
		activeShares: '75',
		popular: false,
	},
];

const PricingPart = () => {
	return (
		<section id="pricing" className="relative overflow-hidden bg-background ">
			<Container>
				<div className="py-16 sm:py-20 lg:py-20 border-t border-[#343145]">
					<div className="relative z-10 mx-auto max-w-[700px] text-center">
						<div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#343145] bg-[#211f30] px-3 py-1.5">
							<span className="h-1.5 w-1.5 rounded-full bg-tertiary" />

							<span className="font-bricolage text-[11px] font-medium text-secondary sm:text-[12px]">Simple pricing</span>
						</div>

						<h2 className="font-bricolage text-[30px] font-bold leading-[1.1] tracking-[-1.2px] text-primary sm:text-[38px] lg:text-[46px]">
							Choose what works
							<span className="block bg-gradient-to-r from-tertiary to-bg bg-clip-text text-transparent">for you.</span>
						</h2>

						<p className="mx-auto mt-4 max-w-[550px] text-[13px] leading-6 text-secondary sm:text-[14px] sm:leading-7">Start sharing securely for free. Upgrade when you need more space, longer expiry, and more active shares.</p>
					</div>

					<div className="relative z-10 mt-10 grid gap-4 lg:grid-cols-3 lg:gap-5">
						{plans.map((plan) => (
							<div key={plan.name} className={`group relative overflow-hidden rounded-2xl border bg-[#151421] p-5 transition-all duration-300 sm:p-6 ${plan.popular ? 'border-tertiary/60 shadow-[0_0_45px_rgba(44,184,111,0.08)]' : 'border-[#343145] hover:border-[#4b465f]'}`}>
								<div className={`pointer-events-none absolute -right-16 -top-16 h-36 w-36 rounded-full blur-[70px] ${plan.popular ? 'bg-tertiary/15' : 'bg-[#3381bf]/10'}`} />

								{plan.popular && (
									<div className="absolute right-5 top-5 rounded-full border border-tertiary/30 bg-tertiary/10 px-2.5 py-1">
										<span className="text-[9px] font-semibold uppercase tracking-[0.7px] text-tertiary">Popular</span>
									</div>
								)}

								<div className="relative z-10">
									<p className="font-bricolage text-[12px] font-semibold tracking-[1.2px] text-secondary">{plan.name}</p>

									<div className="mt-3 flex items-end gap-1">
										<span className="font-bricolage text-[38px] font-bold leading-none tracking-[-1.5px] text-primary">{plan.price}</span>

										<span className="mb-1 text-[12px] text-secondary">/mo</span>
									</div>

									<div className="my-5 h-px bg-[#302e40]" />

									<div className="space-y-3">
										<div className="flex items-center justify-between">
											<span className="text-[12px] text-secondary">Max share size</span>

											<span className="text-[12px] font-semibold text-primary">{plan.maxShare}</span>
										</div>

										<div className="flex items-center justify-between">
											<span className="text-[12px] text-secondary">Max expiry</span>

											<span className="text-[12px] font-semibold text-primary">{plan.expiry}</span>
										</div>

										<div className="flex items-center justify-between">
											<span className="text-[12px] text-secondary">Active shares</span>

											<span className="text-[12px] font-semibold text-primary">{plan.activeShares}</span>
										</div>

										<div className="flex items-center gap-2 pt-1">
											<Check size={13} className="text-tertiary" />

											<span className="text-[12px] text-secondary">Unlimited link uses*</span>
										</div>
									</div>

									<Link href="/pricing" className={`group/button mt-6 flex h-10 w-full items-center justify-center gap-2 rounded-md text-[11px] font-semibold font-bricolage transition-all duration-300 ${plan.popular ? 'bg-tertiary text-black hover:bg-[#f5b77d]' : 'border border-[#343145] bg-[#211f30] text-primary hover:border-tertiary hover:text-tertiary'}`}>
										{plan.name === 'FREE' ? 'Get Started' : `Choose ${plan.name}`}

										<ArrowUpRight size={14} className="transition-transform duration-300 group-hover/button:-translate-y-0.5 group-hover/button:translate-x-0.5" />
									</Link>
								</div>
							</div>
						))}
					</div>

					<div className="relative z-10 mt-8 flex justify-center">
						<Link href="/pricing" className="group font-bricolage inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#343145] bg-[#211f30] px-6 text-[14px] font-semibold text-primary transition-all duration-300 hover:border-tertiary hover:text-tertiary">
							View Full Pricing
							<ArrowUpRight size={15} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
						</Link>
					</div>

					<p className="relative z-10 mt-4 text-center text-[13px] text-[#67637d]">* Unlimited link uses are subject to the active share limits of each tier.</p>
				</div>
			</Container>
		</section>
	);
};

export default PricingPart;
