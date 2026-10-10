'use client';

import { Check, Clock, Download, Files, KeyRound, Lock, Trash2 } from 'lucide-react';
import Container from './Container';

const features = [
	{
		badge: 'Zero-Knowledge Protection',
		title: 'Client-Side Encryption & Key Isolation',
		description: 'File content is encrypted in your browser before upload. Decryption keys stay in the URL fragment (#) and are never sent to Obscura servers.',
		icon: Lock,
		details: ['XChaCha20-Poly1305 in-browser encryption', 'Zero plaintext storage on server infrastructure', 'Cryptographic integrity and authenticity verification'],
	},
	{
		badge: 'Frictionless Recipients',
		title: 'Account-Free Recipient Downloads',
		description: 'Recipients click the link and download original files directly. No sign-up, no login, and no app installation required.',
		icon: Download,
		details: ['Single-click access with zero recipient friction', 'Local in-browser decryption upon retrieval', 'Automatic browser file stream download'],
	},
	{
		badge: 'Multi-File Sharing',
		title: 'Multiple Files in One Share',
		description: 'Select and send multiple files together in a single share link without format restrictions.',
		icon: Files,
		details: ['Arbitrary file type independence', 'Batch multiple files into one link', 'Clean recipient download interface'],
	},
	{
		badge: 'Temporary Access Rules',
		title: 'Configurable Expiration & Usage Caps',
		description: 'Take full control of link longevity. Set custom time limits and cap maximum download counts per share.',
		icon: Clock,
		details: ['Time-based auto-expiration (minutes to days)', 'Download count limits with instant auto-invalidation', 'Customizable parameters within tier limits'],
	},
	{
		badge: 'Instant Control',
		title: 'Manual Revocation & Dashboard',
		description: 'Manage active shares from a personal dashboard. Revoke access instantly whenever needed.',
		icon: KeyRound,
		details: ['One-click instant link kill switch', 'Live active-share monitoring', 'Real-time share lifecycle status updates'],
	},
	{
		badge: 'Data Lifecycle',
		title: 'Automated Server Purge',
		description: 'When a link expires, is revoked, or hits usage caps, data is automatically deleted from storage.',
		icon: Trash2,
		details: ['Zero permanent file retention', 'Automatic background cleanup process', 'Immediate content accessibility shutdown'],
	},
];

const Features = () => {
	return (
		<section id="features" className="relative overflow-hidden bg-background">
			<div className="pointer-events-none absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-tertiary/[0.04] blur-[120px]" />
			<div className="pointer-events-none absolute -right-32 bottom-1/4 h-96 w-96 rounded-full bg-tertiary/[0.04] blur-[120px]" />

			<Container>
				<div className="border-b border-quaternary/30 py-12 sm:py-16 lg:py-20">
					<div className="mx-auto max-w-[760px] text-center">
						<h2 className="mt-4 font-bricolage text-[30px] font-bold leading-[1.1] tracking-[-1.2px] text-primary sm:text-[38px] lg:text-[46px]">
							Built for temporary transfers,
							<span className="block text-tertiary">not permanent cloud storage.</span>
						</h2>
						<p className="mx-auto mt-4 max-w-[620px] text-[14px] leading-6 text-secondary sm:text-[15px] sm:leading-7">Obscura protects your files locally before they leave your device, provides total control over access duration and download limits, and automatically purges data when done.</p>
					</div>

					<div className="mt-10 grid gap-4 lg:mt-14 lg:grid-cols-3 lg:gap-5">
						{features.map((feat, index) => {
							const Icon = feat.icon;
							const spanClass = index === 0 || index === 3 || index === 4 ? 'lg:col-span-1' : 'lg:col-span-2';

							return (
								<div key={feat.title} className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-quaternary/40 bg-input-bg p-7 transition-all duration-500 hover:border-tertiary/50 hover:bg-input-bg hover:shadow-[0_0_30px_rgba(242,174,112,0.06)] sm:p-8 ${spanClass}`}>
									<div className="pointer-events-none absolute -right-4 -top-4 z-0 origin-top-right -rotate-6 text-tertiary/15 transition-all duration-500 ease-out group-hover:scale-125 group-hover:text-tertiary/25">
										<Icon size={140} strokeWidth={1.3} />
									</div>

									<div className="relative z-10">
										<span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-tertiary/90">{feat.badge}</span>
										<h3 className="mt-1.5 font-bricolage text-[19px] font-bold leading-tight text-primary sm:text-[20px]">{feat.title}</h3>
										<p className="mt-2.5 text-[13px] leading-6 text-secondary sm:text-[14px]">{feat.description}</p>
									</div>

									<div className="relative z-10 mt-6 space-y-2 border-t border-quaternary/30 pt-4">
										{feat.details.map((detail) => (
											<div key={detail} className="flex items-center gap-2.5">
												<span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-tertiary/15 text-tertiary">
													<Check size={10} strokeWidth={3} />
												</span>
												<span className="text-[12px] font-medium text-secondary/90">
													{detail.includes('XChaCha20-Poly1305') ? (
														<>
															<span className="font-semibold text-tertiary">XChaCha20-Poly1305</span>
															{detail.replace('XChaCha20-Poly1305', '')}
														</>
													) : (
														detail
													)}
												</span>
											</div>
										))}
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

export default Features;
