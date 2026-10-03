import Image from 'next/image';

export default function FullPageLoader({ label = 'Loading…' }) {
	return (
		<div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
			<div className="relative h-14 w-14 animate-pulse">
				<Image src="/icons/icon.svg" alt="Obscura" width={56} height={56} className="h-full w-full object-contain" priority />
			</div>
			<p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-secondary">{label}</p>
		</div>
	);
}
