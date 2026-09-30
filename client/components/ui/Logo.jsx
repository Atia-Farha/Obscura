// Shared Obscura brand mark
export default function Logo({ className = '' }) {
	return (
		<div className={`flex items-center gap-2 ${className}`}>
			<div className="flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-tertiary">
				<div className="h-1.5 w-1.5 rounded-full bg-tertiary shadow-[0_0_6px_rgba(242,174,112,0.8)]" />
			</div>
			<span className="font-bricolage text-[15px] font-semibold tracking-[0.14em] text-primary">OBSCURA</span>
		</div>
	);
}
