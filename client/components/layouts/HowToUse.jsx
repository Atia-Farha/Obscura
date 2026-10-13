'use client';

import { ArrowRight, Check, FileUp, Link2, LockKeyhole, Pause, Play, SlidersHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Container from './Container';

const steps = [
	{
		title: 'Select your files',
		shortTitle: 'Select Files',
		description: 'Select one or more files. Review the list, remove anything you do not need, and continue to secure sharing.',
		icon: FileUp,
		details: ['Add one file or many at once', 'Supports all file types', 'Review the batch and drop anything you do not need before continuing'],
	},
	{
		title: 'Configure link rules',
		shortTitle: 'Configure Rules',
		description: 'Customize security parameters to dictate download limits and expiration rules for your share link.',
		icon: SlidersHorizontal,
		details: ['Cap the number of allowed downloads', 'Set link expiration duration', 'Automatic self-destruction once limits are met'],
	},
	{
		title: 'Upload & generate link',
		shortTitle: 'Generate Link',
		description: 'Encrypt your files in your browser and produce a secure share link.',
		icon: Link2,
		details: ['Upload your files and get a unique, secure sharing link', 'Copy and save your link, as it will only be shown once', 'You are responsible for storing your sharing link securely'],
	},
	{
		title: 'Share link securely',
		shortTitle: 'Share Link',
		description: 'Distribute the link through any communication channel for direct recipient download.',
		icon: LockKeyhole,
		details: ['Send via chat, email, or messaging platform', 'Recipients can download files directly without creating an account', 'Optionally revoke access anytime from dashboard'],
	},
];

const AUTOPLAY_INTERVAL_MS = 5000;

const HowToUse = () => {
	const [activeStep, setActiveStep] = useState(0);
	const [isPaused, setIsPaused] = useState(false);
	const [progress, setProgress] = useState(0);

	const progressRef = useRef(0);
	const isPausedRef = useRef(isPaused);

	useEffect(() => {
		isPausedRef.current = isPaused;
	}, [isPaused]);

	useEffect(() => {
		let animId;
		let lastTime = performance.now();

		const tick = (now) => {
			const delta = now - lastTime;
			lastTime = now;

			if (!isPausedRef.current) {
				progressRef.current += (delta / AUTOPLAY_INTERVAL_MS) * 100;
				if (progressRef.current >= 100) {
					progressRef.current = 0;
					setActiveStep((current) => (current + 1) % steps.length);
				}
				setProgress(progressRef.current);
			}

			animId = requestAnimationFrame(tick);
		};

		animId = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(animId);
	}, []);

	const handleSelect = (index) => {
		progressRef.current = 0;
		setProgress(0);
		setActiveStep(index);
	};

	const handlePrev = () => {
		progressRef.current = 0;
		setProgress(0);
		setActiveStep((current) => (current - 1 + steps.length) % steps.length);
	};

	const handleNext = () => {
		progressRef.current = 0;
		setProgress(0);
		setActiveStep((current) => (current + 1) % steps.length);
	};

	return (
		<section id="how-to-use" className="relative overflow-hidden bg-background">
			<div className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-tertiary/[0.06] blur-[110px]" />
			<div className="pointer-events-none absolute -right-32 bottom-0 h-72 w-72 rounded-full bg-tertiary/[0.05] blur-[110px]" />

			<Container>
				<div className="relative border-b border-quaternary/30 py-12 sm:py-16 lg:py-20">
					<div className="mx-auto max-w-[680px] text-center">
						<h2 className="font-bricolage text-[30px] font-bold leading-[1.1] tracking-[-1.2px] text-primary sm:text-[38px] lg:text-[46px]">
							From your device
							<span className="block text-tertiary">to theirs, in four steps.</span>
						</h2>
						<p className="mx-auto mt-4 max-w-[580px] text-[14px] leading-6 text-secondary sm:text-[15px] sm:leading-7">Pick your files, set who can open the link and for how long, then send it. Recipients click and download; no account required on their end.</p>
					</div>

					<div className="relative z-10 mx-auto mt-10 lg:mt-14">
						{/* Mobile step tab row */}
						<div className="mb-3 grid grid-cols-2 gap-2 lg:hidden">
							{steps.map((step, index) => {
								const isActive = activeStep === index;
								return (
									<button key={step.title} type="button" onClick={() => handleSelect(index)} aria-pressed={isActive} className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all duration-500 ${isActive ? 'border-tertiary/50 bg-input-bg shadow-[0_0_20px_rgba(242,174,112,0.06)]' : 'border-quaternary/40 bg-input-bg/60 hover:border-quaternary/70 hover:bg-input-bg'}`}>
										<span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tabular-nums transition-colors duration-500 ${isActive ? 'bg-tertiary/15 text-tertiary' : 'bg-quaternary/30 text-secondary/70'}`}>{index + 1}</span>
										<span className={`text-[12px] font-semibold leading-snug whitespace-normal break-words font-bricolage ${isActive ? 'text-primary' : 'text-secondary'}`}>{step.shortTitle}</span>
									</button>
								);
							})}
						</div>

						{/* Two-column grid (desktop) */}
						<div className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr] lg:gap-6 lg:items-stretch">
							{/* Step list (desktop only) */}
							<div className="hidden flex-col gap-3 lg:flex lg:h-full">
								{steps.map((step, index) => {
									const Icon = step.icon;
									const isActive = activeStep === index;
									return (
										<button key={step.title} type="button" onClick={() => handleSelect(index)} aria-pressed={isActive} className={`group flex w-full flex-1 items-center gap-4 rounded-xl border p-4 text-left transition-all duration-500 sm:p-5 ${isActive ? 'border-tertiary/50 bg-input-bg shadow-[0_0_30px_rgba(242,174,112,0.06)]' : 'border-quaternary/40 bg-input-bg/60 hover:border-quaternary/70 hover:bg-input-bg'}`}>
											<div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors duration-500 ${isActive ? 'border-tertiary/40 bg-tertiary/10 text-tertiary' : 'border-quaternary/50 bg-background text-secondary group-hover:text-primary'}`}>
												<Icon size={19} strokeWidth={1.7} />
											</div>

											<div className="min-w-0 flex-1">
												<span className={`text-[11px] font-medium uppercase tracking-[0.18em] ${isActive ? 'text-tertiary/90' : 'text-secondary/70'}`}>Step {index + 1}</span>
												<h3 className={`mt-1 font-bricolage text-[14px] font-semibold sm:text-[15px] ${isActive ? 'text-primary' : 'text-secondary group-hover:text-primary'}`}>{step.title}</h3>
											</div>

											<ArrowRight size={16} className={`shrink-0 transition-all duration-500 ${isActive ? 'translate-x-0.5 text-tertiary' : 'text-quaternary group-hover:translate-x-0.5 group-hover:text-primary'}`} />
										</button>
									);
								})}
							</div>

							{/* Step detail card */}
							<div className="relative flex flex-col overflow-hidden rounded-2xl border border-quaternary/40 bg-input-bg p-5 sm:p-8 lg:p-9">
								<div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-tertiary/[0.10] blur-[70px]" />

								<div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-quaternary/20">
									<div style={{ width: `${progress}%` }} className="h-full bg-tertiary transition-none" />
								</div>

								<div className="relative flex items-center justify-between">
									<div className="flex items-center gap-3 lg:block">
										<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-tertiary/30 bg-tertiary/10 text-tertiary lg:h-12 lg:w-12">
											{(() => {
												const Icon = steps[activeStep].icon;
												return <Icon size={20} strokeWidth={1.6} className="lg:hidden" />;
											})()}
											{(() => {
												const Icon = steps[activeStep].icon;
												return <Icon size={22} strokeWidth={1.6} className="hidden lg:block" />;
											})()}
										</div>
										{/* Step label beside icon (mobile only) */}
										<span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-tertiary/80 lg:hidden">
											Step {activeStep + 1} of {steps.length}
										</span>
									</div>

									<button type="button" onClick={() => setIsPaused((prev) => !prev)} aria-label={isPaused ? 'Resume step autoplay' : 'Pause step autoplay'} title={isPaused ? 'Resume autoplay' : 'Pause autoplay'} className="flex h-8 w-8 items-center justify-center rounded-lg border border-quaternary/40 bg-background/60 text-secondary transition-colors duration-500 hover:border-tertiary/40 hover:bg-input-bg hover:text-primary">
										{isPaused ? <Play size={14} className="ml-0.5 text-tertiary" /> : <Pause size={14} />}
									</button>
								</div>

								<div className="relative">
									<h3 className="mt-4 font-bricolage text-[20px] font-bold tracking-[-0.5px] text-primary sm:text-[22px] lg:mt-5 lg:text-[26px]">{steps[activeStep].title}</h3>

									<p className="mt-2.5 text-[13px] leading-6 text-secondary sm:text-[14px] lg:mt-3 lg:max-w-[460px]">{steps[activeStep].description}</p>

									<div className="mt-5 space-y-2 lg:mt-6 lg:space-y-2.5">
										{steps[activeStep].details.map((detail) => (
											<div key={detail} className="flex items-start gap-3">
												<span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-tertiary/10 text-tertiary">
													<Check size={12} strokeWidth={2.5} />
												</span>
												<span className="text-[13px] leading-6 text-secondary sm:text-[14px]">{detail}</span>
											</div>
										))}
									</div>
								</div>

								<div className="relative mt-6 flex items-center justify-between border-t border-quaternary/30 pt-4 lg:mt-8 lg:pt-5">
									<button type="button" onClick={handlePrev} className="group/prev inline-flex items-center gap-1.5 font-bricolage text-[12px] font-semibold text-secondary transition-colors duration-500 hover:text-primary">
										<ArrowRight size={14} className="rotate-180 transition-transform duration-500 group-hover/prev:-translate-x-0.5" />
										Previous
									</button>

									{/* Mobile dot indicators */}
									<div className="flex items-center gap-1.5 lg:hidden">
										{steps.map((_, i) => (
											<button key={i} type="button" onClick={() => handleSelect(i)} aria-label={`Go to step ${i + 1}`} className={`rounded-full transition-all duration-500 ${i === activeStep ? 'h-1.5 w-4 bg-tertiary' : 'h-1.5 w-1.5 bg-quaternary/60 hover:bg-quaternary'}`} />
										))}
									</div>

									<button type="button" onClick={handleNext} className="group inline-flex items-center gap-1.5 font-bricolage text-[12px] font-semibold text-tertiary transition-colors duration-500 hover:text-primary">
										{activeStep === steps.length - 1 ? 'Start again' : 'Next step'}
										<ArrowRight size={14} className="transition-transform duration-500 group-hover:translate-x-0.5" />
									</button>
								</div>
							</div>
						</div>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default HowToUse;
