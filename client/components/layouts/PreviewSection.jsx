import Image from 'next/image';
import Container from '../layouts/Container';

const PreviewSection = () => {
	return (
		<section className="bg-background relative overflow-hidden py-10 lg:py-14">
			<Container>
				<div className="relative mx-auto mt-6 w-full max-w-[950px]">
					<div className="absolute inset-x-[10%] top-10 -z-10 h-[70%] rounded-full bg-indigo-500/20 blur-[100px]" />

					<div className="overflow-hidden rounded-2xl border border-[#302e40] bg-[#0f0e17] p-2 shadow-[0_0_80px_rgba(99,102,241,0.12)] sm:rounded-3xl sm:p-3">
						<div className="overflow-hidden rounded-xl border border-[#302e40]/70">
							<Image src="/imagepreview.jpg" alt="OBSCURA secure file sharing dashboard" width={1000} height={700} className="h-auto w-full" priority />
						</div>
					</div>
				</div>

				<div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
					<div className="rounded-xl border border-[#302e40] bg-quaternary px-5 py-4 text-center">
						<h3 className="font-bricolage text-[14px] font-semibold text-ordinary">Secure Links</h3>
						<p className="mt-1 text-xs text-primary">Share files with controlled access.</p>
					</div>

					<div className="rounded-xl border border-[#302e40] bg-quaternary px-5 py-4 text-center">
						<h3 className="font-bricolage text-[14px] font-semibold text-ordinary">Easy Management</h3>
						<p className="mt-1 text-xs text-primary">Manage files and links from one place.</p>
					</div>

					<div className="rounded-xl border border-[#302e40] bg-quaternary px-5 py-4 text-center">
						<h3 className="font-bricolage text-[14px] font-semibold text-ordinary">Full Control</h3>
						<p className="mt-1 text-xs text-primary">Keep control over your shared files.</p>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default PreviewSection;
