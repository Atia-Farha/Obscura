'use client';

import { ArrowRight, Check, FileUp, Link2, LockKeyhole, SlidersHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Container from './Container';

const steps = [
	{
		title: 'Select your files',
		description: 'Pick a single file or a batch. Review the list, remove anything you do not need, and continue to protection.',
		icon: FileUp,
		details: ['Add one file or many at once', 'Review the batch before continuing', 'Drop anything you want to leave out'],
	},
	{
		title: 'Protect in the browser',
		description: 'Obscura encrypts and integrity-checks every file in your browser. The server only ever receives protected content.',
		icon: LockKeyhole,
		details: ['Encryption runs locally first', 'Integrity and authenticity are sealed in', 'No plaintext ever leaves your device'],
	},
	{
		title: 'Set your limits',
		description: 'Choose how long the link lives and how many times it can be opened, within the limits of your plan.',
		icon: SlidersHorizontal,
		details: ['Cap the number of allowed downloads', 'Pick an expiration that fits your plan', 'Review your settings before generating'],
	},
	{
		title: 'Share the link',
		description: 'A unique temporary URL is created. Send it through any channel and watch access activity from your dashboard.',
		icon: Link2,
		details: ['Recipients never need an Obscura account', 'The link self-destructs on schedule', 'Revoke manually or track activity any time'],
	},
];

const AUTOPLAY_INTERVAL_MS = 5000;

const HowToUse = () => {
	const [activeStep, setActiveStep] = useState(0);
	const [isAutoplayPaused, setIsAutoplayPaused] = useState(false);
	const [autoplayTick, setAutoplayTick] = useState(0);
	const sectionRef = useRef(null);
	const isPausedRef = useRef(false);
	const isInViewRef = useRef(false);
	const isHiddenRef = useRef(false);
	const prefersReducedMotionRef = useRef(false);
	const lastPointerDownAtRef = useRef(0);

	const shouldAutoplay = () => !isPausedRef.current && isInViewRef.current && !isHiddenRef.current && !prefersReducedMotionRef.current;

	useEffect(() => {
		if (typeof window === 'undefined') return;

		const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
		prefersReducedMotionRef.current = motionQuery.matches;

		const onMotionChange = (event) => {
			prefersReducedMotionRef.current = event.matches;
			setAutoplayTick((t) => t + 1);
		};

		const onVisibilityChange = () => {
			isHiddenRef.current = document.hidden;
			setAutoplayTick((t) => t + 1);
		};

		isHiddenRef.current = document.hidden;

		const observer = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					isInViewRef.current = entry.isIntersecting;
				});
				setAutoplayTick((t) => t + 1);
			},
			{ threshold: 0.25 },
		);

		if (sectionRef.current) {
			observer.observe(sectionRef.current);
		}

		document.addEventListener('visibilitychange', onVisibilityChange);
		motionQuery.addEventListener('change', onMotionChange);

		return () => {
			observer.disconnect();
			document.removeEventListener('visibilitychange', onVisibilityChange);
			motionQuery.removeEventListener('change', onMotionChange);
		};
	}, []);

	useEffect(() => {
		if (!shouldAutoplay()) return undefined;

		const id = window.setTimeout(() => {
			setActiveStep((current) => (current + 1) % steps.length);
		}, AUTOPLAY_INTERVAL_MS);

		return () => window.clearTimeout(id);
	}, [activeStep, autoplayTick]);

	const handleSelect = (index) => {
		setActiveStep(index);
	};

	const handlePrev = () => {
		setActiveStep((current) => (current - 1 + steps.length) % steps.length);
	};

	const handleNext = () => {
		setActiveStep((current) => (current + 1) % steps.length);
	};

	const handleMouseEnter = () => {
		isPausedRef.current = true;
		setIsAutoplayPaused(true);
		setAutoplayTick((t) => t + 1);
	};

	const handleMouseLeave = () => {
		isPausedRef.current = false;
		setIsAutoplayPaused(false);
		setAutoplayTick((t) => t + 1);
	};

	const handlePointerDownCapture = () => {
		lastPointerDownAtRef.current = Date.now();
	};

	const handleFocusCapture = () => {
		// Ignore focus events that immediately follow a pointer click — those are
		// side-effects of a mouse interaction, not real keyboard navigation.
		if (Date.now() - lastPointerDownAtRef.current < 250) return;
		isPausedRef.current = true;
		setIsAutoplayPaused(true);
		setAutoplayTick((t) => t + 1);
	};

	const handleBlurCapture = (event) => {
		if (!event.currentTarget.contains(event.relatedTarget)) {
			isPausedRef.current = false;
			setIsAutoplayPaused(false);
			setAutoplayTick((t) => t + 1);
		}
	};

	return (
		<section id="how-to-use" ref={sectionRef} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} onPointerDownCapture={handlePointerDownCapture} onFocusCapture={handleFocusCapture} onBlurCapture={handleBlurCapture} className="relative overflow-hidden bg-background">
			<div className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-tertiary/[0.06] blur-[110px]" />
			<div className="pointer-events-none absolute -right-32 bottom-0 h-72 w-72 rounded-full bg-tertiary/[0.05] blur-[110px]" />

			<Container>
				<div className="relative border-b border-quaternary/30 py-12 sm:py-16 lg:py-20">
					<div className="mx-auto max-w-[680px] text-center">
						<h2 className="font-bricolage text-[30px] font-bold leading-[1.1] tracking-[-1.2px] text-primary sm:text-[38px] lg:text-[46px]">
							From your device
							<span className="block text-tertiary">to theirs, in four steps.</span>
						</h2>

						<p className="mx-auto mt-4 max-w-[580px] text-[14px] leading-6 text-secondary sm:text-[15px] sm:leading-7">Protect a file locally, set the access you want, and hand over a temporary link. Your recipient decrypts it in their browser and downloads the original without signing up for anything.</p>
					</div>

					<div className="relative z-10 mx-auto mt-10 grid gap-5 lg:mt-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-6 lg:items-stretch">
						{/* Step list (left) */}
						<div className="flex flex-col gap-3 lg:h-full">
							{steps.map((step, index) => {
								const Icon = step.icon;
								const isActive = activeStep === index;

								return (
									<button key={step.title} type="button" onClick={() => handleSelect(index)} aria-pressed={isActive} className={`group flex w-full flex-1 items-center gap-4 rounded-xl border p-4 text-left transition-all duration-300 sm:p-5 ${isActive ? 'border-tertiary/50 bg-input-bg shadow-[0_0_30px_rgba(242,174,112,0.06)]' : 'border-quaternary/40 bg-input-bg/60 hover:border-quaternary/70 hover:bg-input-bg'}`}>
										<div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors ${isActive ? 'border-tertiary/40 bg-tertiary/10 text-tertiary' : 'border-quaternary/50 bg-background text-secondary group-hover:text-primary'}`}>
											<Icon size={19} strokeWidth={1.7} />
										</div>

										<div className="min-w-0 flex-1">
											<span className={`text-[11px] font-medium uppercase tracking-[0.18em] ${isActive ? 'text-tertiary/90' : 'text-secondary/70'}`}>Step {index + 1}</span>
											<h3 className={`mt-1 font-bricolage text-[14px] font-semibold sm:text-[15px] ${isActive ? 'text-primary' : 'text-secondary group-hover:text-primary'}`}>{step.title}</h3>
										</div>

										<ArrowRight size={16} className={`shrink-0 transition-all ${isActive ? 'translate-x-0.5 text-tertiary' : 'text-quaternary group-hover:translate-x-0.5 group-hover:text-primary'}`} />
									</button>
								);
							})}
						</div>

						{/* Step detail (right) */}
						<div className="relative flex min-h-[340px] flex-col overflow-hidden rounded-2xl border border-quaternary/40 bg-input-bg p-6 sm:min-h-[360px] sm:p-8 lg:p-9">
							<div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-tertiary/[0.10] blur-[70px]" />

							{/* Auto-advance progress bar */}
							<div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-quaternary/20">
								<div key={activeStep} className="how-to-use-progress h-full bg-tertiary" style={{ animationPlayState: isAutoplayPaused ? 'paused' : 'running' }} />
							</div>

							<div className="relative">
								<div className="flex h-12 w-12 items-center justify-center rounded-xl border border-tertiary/30 bg-tertiary/10 text-tertiary">
									{(() => {
										const Icon = steps[activeStep].icon;
										return <Icon size={22} strokeWidth={1.6} />;
									})()}
								</div>

								<h3 className="mt-5 font-bricolage text-[22px] font-bold tracking-[-0.6px] text-primary sm:text-[26px]">{steps[activeStep].title}</h3>

								<p className="mt-3 max-w-[460px] text-[13px] leading-6 text-secondary sm:text-[14px]">{steps[activeStep].description}</p>

								<div className="mt-6 space-y-2.5">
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

							<div className="relative mt-8 flex items-center justify-between border-t border-quaternary/30 pt-5">
								<button type="button" onClick={handlePrev} className="group/prev inline-flex items-center gap-1.5 font-bricolage text-[12px] font-semibold text-secondary transition-colors hover:text-primary">
									<ArrowRight size={14} className="rotate-180 transition-transform group-hover/prev:-translate-x-0.5" />
									Previous
								</button>

								<button type="button" onClick={handleNext} className="group inline-flex items-center gap-1.5 font-bricolage text-[12px] font-semibold text-tertiary transition-colors hover:text-primary">
									{activeStep === steps.length - 1 ? 'Start again' : 'Next step'}
									<ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
								</button>
							</div>
						</div>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default HowToUse;
