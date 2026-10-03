import Image from 'next/image';

export default function Logo({ className = '', size = 'md', showText = true }) {
	const sizes = {
		sm: { box: 'h-6 w-6', img: 24 },
		md: { box: 'h-7 w-7', img: 28 },
		lg: { box: 'h-10 w-10', img: 40 },
		xl: { box: 'h-16 w-16', img: 64 },
	};
	const s = sizes[size] ?? sizes.md;

	return (
		<div className={`flex items-center gap-0.5 ${className}`}>
			<div className={`relative ${s.box} shrink-0 overflow-hidden rounded-lg`}>
				<Image src="/icons/icon.svg" alt="Obscura" width={s.img} height={s.img} className="h-full w-full object-contain" priority />
			</div>
			{showText && (
				<div className="flex flex-col leading-none">
					<span className="font-bricolage text-[15px] font-semibold tracking-[0.18em] text-primary">OBSCURA</span>
					<span className="mt-1 text-[9px] font-medium uppercase tracking-[0.25em] text-secondary/70">Encrypted sharing</span>
				</div>
			)}
		</div>
	);
}
