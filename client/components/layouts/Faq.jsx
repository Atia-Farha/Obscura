'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import Container from './Container';

const faqs = [
	{
		question: 'Is Obscura really zero-knowledge?',
		answer: "Yes. Encryption and integrity verification run in your browser before any byte is uploaded. The server only ever stores protected content, the decryption key never leaves your device, and the link in your recipient's hand is the only thing that can turn it back into the original file.",
	},
	{
		question: 'Is this end-to-end encrypted?',
		answer: "Yes. The content is encrypted on the sender's device and only decrypted in the recipient's browser. The transfer is over HTTPS, and the server never holds the key needed to read the plaintext.",
	},
	{
		question: 'Do my recipients need an account?',
		answer: 'No. Recipients open the link, the protected content downloads to their browser, decryption happens locally, and the original file is offered for download. No Obscura account, no sign-up, no app install.',
	},
	{
		question: 'What file types are supported?',
		answer: 'Any. Obscura treats files as opaque bytes and is not restricted to documents, images, or archives. You can send source code, design files, video, project archives, database exports, and more.',
	},
	{
		question: 'Can I limit how many times a link is opened?',
		answer: 'Yes. Every share can be created with a specific usage cap. Once the cap is reached, the link is invalidated automatically. You can also revoke a share manually from your dashboard at any time.',
	},
	{
		question: 'What happens when a link expires?',
		answer: 'The link stops working. Recipients see a clear expiry page instead of the file, and the protected data enters the automatic cleanup process. Expired shares are removed from the platform on the same lifecycle.',
	},
	{
		question: 'Is my data deleted after a share ends?',
		answer: "Yes. When a share expires, reaches its usage limit, or is revoked, the protected data enters the platform's automatic cleanup process. Obscura is designed around temporary storage, not permanent cloud storage.",
	},
	{
		question: 'What happens if I lose the generated link?',
		answer: 'For your privacy, the full link is only shown to you once on the generated-link page and is not stored in a recoverable form on our servers. If you lose it, the share itself stays active, but you will need to revoke it and create a new share to share the file again. Copy the link to a safe place as soon as it is generated.',
	},
	{
		question: 'Do I need a credit card to use the free tier?',
		answer: 'No. The free tier is free to use forever and does not require a credit card to sign up. You can create an account, protect a file, and share a link without ever entering payment details.',
	},
	{
		question: 'Can I cancel or get a refund on a paid plan?',
		answer: 'Paid plans are billed monthly and can be cancelled at any time from your account settings. You keep access to paid features until the end of the current billing period. Refunds are handled case by case, so contact support if you have any issues.',
	},
];

const Faq = () => {
	const [openIndex, setOpenIndex] = useState(0);

	const toggle = (index) => {
		setOpenIndex((current) => (current === index ? null : index));
	};

	return (
		<section id="faq" className="relative overflow-hidden bg-background">
			<div className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-tertiary/[0.06] blur-[110px]" />
			<div className="pointer-events-none absolute -right-32 bottom-0 h-72 w-72 rounded-full bg-tertiary/[0.05] blur-[110px]" />

			<Container>
				<div className="border-b border-quaternary/30 py-12 sm:py-16 lg:py-20">
					<div className="relative z-10 mx-auto max-w-[700px] text-center">
						<h2 className="font-bricolage text-[30px] font-bold leading-[1.1] tracking-[-1.2px] text-primary sm:text-[38px] lg:text-[46px]">
							Before you send,
							<span className="block text-tertiary">the questions you&apos;d ask.</span>
						</h2>

						<p className="mx-auto mt-4 max-w-[580px] text-[14px] leading-6 text-secondary sm:text-[15px] sm:leading-7">Everything you need to know about how Obscura protects your files, controls your shares, and respects your privacy.</p>
					</div>

					<div className="relative z-10 mx-auto mt-10 max-w-[820px] space-y-3 lg:mt-14">
						{faqs.map((item, index) => {
							const isOpen = openIndex === index;
							const panelId = `faq-panel-${index}`;
							const buttonId = `faq-q-${index}`;

							return (
								<div key={item.question} className="group relative overflow-hidden rounded-2xl border border-quaternary/40 bg-input-bg transition-all duration-500 hover:border-quaternary/70">
									<button type="button" id={buttonId} aria-expanded={isOpen} aria-controls={panelId} onClick={() => toggle(index)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors duration-500 sm:px-6 sm:py-5">
										<span className="font-bricolage text-[14px] font-semibold text-primary sm:text-[15px] lg:text-[16px]">{item.question}</span>

										<ChevronDown size={18} strokeWidth={1.7} className={`shrink-0 text-secondary transition-all duration-500 motion-safe:group-aria-expanded:rotate-180 motion-safe:group-aria-expanded:text-tertiary ${isOpen ? 'rotate-180 text-tertiary' : ''}`} />
									</button>

									<div id={panelId} role="region" aria-labelledby={buttonId} hidden={!isOpen} className={`grid transition-all duration-500 ease-out motion-safe:duration-500 ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
										<div className="overflow-hidden">
											<p className="px-5 pb-5 text-[13px] leading-6 text-secondary sm:px-6 sm:pb-6 sm:text-[14px] sm:leading-7">{item.answer}</p>
										</div>
									</div>
								</div>
							);
						})}
					</div>
				</div>
			</Container>
		</section>
	);
};

export default Faq;
