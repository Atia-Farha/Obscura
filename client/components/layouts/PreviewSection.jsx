import Image from 'next/image';
import Container from '../layouts/Container';

const PreviewSection = () => {
	return (
		<section id="preview" className="bg-background relative overflow-hidden">
			<Container>
				<div className="pt-6 sm:pt-8 lg:pt-10 pb-6 sm:pb-8 lg:pb-16">
					<div className="relative mx-auto mt-6 w-full max-w-[950px]">
						<div className="absolute inset-x-[10%] top-10 -z-10 h-[70%] rounded-full bg-indigo-500/20 blur-[100px]" />

						<div className="overflow-hidden rounded-2xl border border-[#302e40] bg-[#0f0e17] shadow-[0_0_80px_rgba(99,102,241,0.12)] sm:rounded-3xl">
							<div className="overflow-hidden rounded-xl border border-[#302e40]/70">
								<Image src="/imagepreview.jpg" alt="OBSCURA secure file sharing dashboard" width={1000} height={700} className="h-auto w-full" priority />
							</div>
						</div>
					</div>

					<div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
						<div className="rounded-xl border border-[#302e40] bg-quaternary px-5 py-4 text-center">
							<h3 className="font-bricolage text-[14px] font-semibold text-tertiary">Secure Links</h3>
							<p className="mt-1 text-xs text-secondary">Share files with controlled access.</p>
						</div>

						<div className="rounded-xl border border-[#302e40] bg-quaternary px-5 py-4 text-center">
							<h3 className="font-bricolage text-[14px] font-semibold text-tertiary">Easy Management</h3>
							<p className="mt-1 text-xs text-secondary">Manage files and links from one place.</p>
						</div>

						<div className="rounded-xl border border-[#302e40] bg-quaternary px-5 py-4 text-center">
							<h3 className="font-bricolage text-[14px] font-semibold text-tertiary">Full Control</h3>
							<p className="mt-1 text-xs text-secondary">Keep control over your shared files.</p>
						</div>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default PreviewSection;
