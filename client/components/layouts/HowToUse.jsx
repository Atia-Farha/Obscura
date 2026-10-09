'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Clock3, FileUp, Link2, LockKeyhole, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import Container from './Container';

const steps = [
	{
		number: '01',
		title: 'Upload your files',
		description: 'Select one or multiple files and review them before creating your secure sharing link.',
		icon: FileUp,
		details: ['Select multiple files', 'Review selected files', 'Remove unwanted files'],
	},
	{
		number: '02',
		title: 'Customize your link',
		description: 'Configure the expiration time and allowed link uses according to your needs and plan.',
		icon: SlidersHorizontal,
		details: ['Set an expiration time', 'Configure link usage', 'Review your settings'],
	},
	{
		number: '03',
		title: 'Generate your link',
		description: 'Create your sharing link after checking your selected files and sharing preferences.',
		icon: LockKeyhole,
		details: ['Confirm your files', 'Check your settings', 'Generate your link'],
	},
	{
		number: '04',
		title: 'Share with confidence',
		description: 'Copy your link and share it with your intended recipients while keeping your configured limits in place.',
		icon: Link2,
		details: ['Copy your link', 'Share with recipients', 'Respect expiry and usage limits'],
	},
];

const HowToUse = () => {
	const [activeStep, setActiveStep] = useState(0);

	return (
		<section id="how-to-use" className="relative overflow-hidden bg-background pb-12 sm:pb-14 lg:pb-16">
			<div className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-tertiary/[0.07] blur-[110px]" />
			<div className="pointer-events-none absolute -right-32 bottom-0 h-72 w-72 rounded-full bg-[#3381bf]/[0.08] blur-[110px]" />

			<Container>
				<div className="relative text-center border-t border-[#343145] pt-12 sm:pt-14 lg:pt-16">
					<div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#343145] bg-[#211f30] px-3 py-1.5">
						<span className="h-1.5 w-1.5 rounded-full bg-tertiary shadow-[0_0_10px_rgba(44,184,111,0.7)]" />
						<span className="font-bricolage text-[14px] font-medium text-secondary sm:text-xs">Simple by design</span>
					</div>

					<h2 className="font-bricolage text-[30px] font-bold leading-[1.1] tracking-[-1.2px] text-primary sm:text-[38px] lg:text-[46px]">How to use</h2>

					<p className="mx-auto mt-2 max-w-[530px] md:text-[14px] lg:text-[16px] leading-5 text-secondary sm:text-[14px]">Secure file sharing doesn't have to be complicated. Follow four simple steps to create and share your link.</p>
				</div>

				<div className="relative z-10 mx-auto mt-10 grid gap-5 lg:mt-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-8">
					<div className="space-y-3">
						{steps.map((step, index) => {
							const Icon = step.icon;
							const isActive = activeStep === index;

							return (
								<button key={step.number} type="button" onClick={() => setActiveStep(index)} aria-pressed={isActive} className={`group flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-all duration-300 sm:p-5 ${isActive ? 'border-tertiary/50 bg-[#211f30] shadow-[0_0_30px_rgba(44,184,111,0.05)]' : 'border-[#343145] bg-[#151421] hover:border-[#4b465f]'}`}>
									<div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${isActive ? 'border-tertiary/30 bg-tertiary/10 text-tertiary' : 'border-[#343145] bg-[#211f30] text-secondary group-hover:text-primary'}`}>
										<Icon size={19} strokeWidth={1.7} />
									</div>

									<div className="min-w-0 flex-1">
										<span className="font-bricolage text-[14px] font-semibold tracking-[1.5px] text-[#77728e]">STEP {step.number}</span>
										<h3 className={`mt-1 font-bricolage text-[13px] font-semibold sm:text-[14px] ${isActive ? 'text-primary' : 'text-secondary'}`}>{step.title}</h3>
									</div>

									<ArrowUpRight size={16} className={`shrink-0 transition-all ${isActive ? 'text-tertiary' : 'text-[#67637d] group-hover:text-primary'}`} />
								</button>
							);
						})}
					</div>

					<div className="relative flex min-h-[310px] flex-col overflow-hidden rounded-2xl border border-[#343145] bg-[#151421] p-5 sm:min-h-[330px] sm:p-7 lg:p-8">
						<div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-tertiary/[0.08] blur-[70px]" />

						<div className="relative  mt-4">
							{(() => {
								const Icon = steps[activeStep].icon;

								return (
									<div className="flex h-12 w-12 items-center justify-center rounded-xl border border-tertiary/25 bg-tertiary/[0.08] text-tertiary">
										<Icon size={23} strokeWidth={1.6} />
									</div>
								);
							})()}

							<h3 className="mt-4 font-bricolage text-[22px] font-bold tracking-[-0.6px] text-primary sm:text-[27px]">{steps[activeStep].title}</h3>

							<p className="mt-3 max-w-[450px] lg:text-[14px] leading-5 text-secondary text-[13px]">{steps[activeStep].description}</p>

							<div className="mt-5 space-y-2">
								{steps[activeStep].details.map((detail) => (
									<div key={detail} className="flex items-center gap-2.5">
										<span className="flex h-5 w-5 items-center justify-center rounded-full bg-tertiary/10 text-tertiary">
											<Check size={12} />
										</span>
										<span className="lg:text-[13px] text-secondary text-xs">{detail}</span>
									</div>
								))}
							</div>
						</div>

						<div className="relative mt-auto flex items-center justify-between border-t border-[#302e40] pt-5">
							<span className="text-[13px] text-secondary">
								{activeStep + 1} / {steps.length} steps
							</span>

							<button type="button" onClick={() => setActiveStep((current) => (current + 1) % steps.length)} className="group inline-flex items-center gap-2 font-bricolage text-[11px] font-semibold text-tertiary transition-colors hover:text-primary">
								{activeStep === steps.length - 1 ? 'Start again' : 'Next step'}
								<ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
							</button>
						</div>
					</div>
				</div>

				<div className="relative mx-auto mt-4 grid  gap-3 sm:grid-cols-2">
					<div className="flex items-start gap-3 rounded-xl border border-[#343145] bg-[#151421]/80 p-4">
						<Clock3 size={17} className="mt-0.5 shrink-0 text-tertiary" />
						<div>
							<h4 className="font-bricolage text-[14px] font-semibold text-primary">Set your own expiry</h4>
							<p className="mt-1 text-[13px] leading-5 text-secondary">Configure the link's lifetime within your subscription plan's limits.</p>
						</div>
					</div>

					<div className="flex items-start gap-3 rounded-xl border border-[#343145] bg-[#151421]/80 p-4">
						<LockKeyhole size={17} className="mt-0.5 shrink-0 text-tertiary" />
						<div>
							<h4 className="font-bricolage text-[14px] font-semibold text-primary">Keep sharing controlled</h4>
							<p className="mt-1 text-[13px] leading-5 text-secondary">Use the available link settings to manage access to your shares.</p>
						</div>
					</div>
				</div>

				<div className="relative z-10 mt-8 text-center">
					<Link href="/dashboard" className="group inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-tertiary px-6 font-bricolage text-[12px] font-semibold text-background transition-all duration-300 hover:bg-[#f5b77d]">
						Try OBSCURA now
						<ArrowUpRight size={15} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
					</Link>
				</div>
			</Container>
		</section>
	);
};

export default HowToUse;
