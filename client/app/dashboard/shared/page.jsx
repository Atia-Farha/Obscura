// Shared links page
export const metadata = {
	title: 'Shared · Obscura',
};

export default function SharedPage() {
	return (
		<div className="space-y-3">
			<header>
				<h1 className="font-bricolage text-[22px] font-bold tracking-tight text-tertiary sm:text-2xl">Past Shares</h1>
				<p className="mt-1 text-[12px] text-secondary sm:text-sm">Files you have shared and links you have sent.</p>
			</header>

			<section className="rounded-2xl border border-dashed border-quaternary bg-quaternary/10 px-6 py-16 text-center">
				<p className="text-[13px] font-medium text-primary sm:text-sm">No shared links yet</p>
				<p className="mt-1 text-[11px] text-secondary sm:text-xs">Generated links will appear here once you start sharing.</p>
			</section>
		</div>
	);
}
