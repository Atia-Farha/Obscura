// Settings page
export const metadata = {
	title: 'Settings · Obscura',
};

export default function SettingsPage() {
	return (
		<div className="space-y-3">
			<header>
				<h1 className="font-bricolage text-[22px] font-bold tracking-tight text-tertiary sm:text-2xl">Settings</h1>
				<p className="mt-1 text-[12px] text-secondary sm:text-sm">Account preferences and security options.</p>
			</header>

			<section className="rounded-2xl border border-dashed border-quaternary bg-quaternary/10 px-6 py-16 text-center">
				<p className="text-[13px] font-medium text-primary sm:text-sm">Coming soon</p>
				<p className="mt-1 text-[11px] text-secondary sm:text-xs">Account, security, and notification preferences will live here.</p>
			</section>
		</div>
	);
}
