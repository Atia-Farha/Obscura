// Shared card primitives for the dashboard surface area.
export function Card({ children, accent = false, danger = false, className = '' }) {
	const tone = danger ? 'border-red-500/25 bg-gradient-to-br from-red-500/[0.04] via-quaternary/15 to-quaternary/20' : accent ? 'border-tertiary/40 bg-gradient-to-br from-quaternary/30 via-quaternary/15 to-quaternary/20 shadow-[0_0_0_1px_rgba(242,174,112,0.08)]' : 'border-quaternary/70 bg-gradient-to-br from-quaternary/30 via-quaternary/15 to-quaternary/20';

	return (
		<section className={`relative overflow-hidden rounded-2xl border backdrop-blur-sm transition-all duration-200 ${tone} ${className}`}>
			{accent && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-tertiary/60 to-transparent" />}
			{children}
		</section>
	);
}

export function CardHeader({ eyebrow, title, description, action }) {
	return (
		<div className="flex items-start justify-between gap-4">
			<div className="space-y-1.5">
				{eyebrow && <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-tertiary/80">{eyebrow}</span>}
				<h2 className="font-bricolage text-[17px] font-semibold tracking-tight text-primary sm:text-[19px]">{title}</h2>
				{description && <p className="max-w-md text-[12.5px] leading-relaxed text-secondary">{description}</p>}
			</div>
			{action}
		</div>
	);
}
