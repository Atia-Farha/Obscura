// Lightweight skeleton shown while the ShareFormClient chunk is loading.
// Stays out of the lazy chunk so it ships in the page bundle immediately.
export default function ShareFormSkeleton() {
	return (
		<div className="space-y-6" aria-hidden="true">
			<div className="space-y-3 rounded-2xl border border-quaternary/70 bg-gradient-to-br from-quaternary/30 via-quaternary/15 to-quaternary/20 p-5 sm:p-7">
				<div className="h-4 w-24 animate-pulse rounded bg-quaternary/60" />
				<div className="h-5 w-40 animate-pulse rounded bg-quaternary/50" />
				<div className="mt-2 h-3 w-72 animate-pulse rounded bg-quaternary/40" />
				<div className="mt-6 h-40 animate-pulse rounded-xl border-2 border-dashed border-quaternary/40 bg-quaternary/10" />
			</div>

			<div className="space-y-3 rounded-2xl border border-quaternary/70 bg-gradient-to-br from-quaternary/30 via-quaternary/15 to-quaternary/20 p-5 sm:p-7">
				<div className="h-4 w-24 animate-pulse rounded bg-quaternary/60" />
				<div className="h-5 w-36 animate-pulse rounded bg-quaternary/50" />
				<div className="mt-2 h-3 w-64 animate-pulse rounded bg-quaternary/40" />
				<div className="mt-6 grid grid-cols-2 gap-3">
					<div className="h-12 animate-pulse rounded-xl bg-quaternary/40" />
					<div className="h-12 animate-pulse rounded-xl bg-quaternary/40" />
				</div>
			</div>
		</div>
	);
}
