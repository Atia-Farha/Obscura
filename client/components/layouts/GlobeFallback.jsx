// Static placeholder for the WebGL globe on auth pages.
// The real CobeGlobe (which spins up a WebGL context and a requestAnimationFrame
// loop on every render) is loaded lazily via next/dynamic so it doesn't block
// the initial paint of /login and /signup.
export default function GlobeFallback() {
	return (
		<section aria-hidden="true" className="relative w-full overflow-hidden">
			<div className="relative mx-auto w-full max-w-[400px] aspect-square">
				<div className="pointer-events-none absolute inset-[15%] rounded-full bg-tertiary/10 blur-[80px]" />
				<div className="relative h-full w-full rounded-full border border-quaternary/40 bg-gradient-to-br from-quaternary/20 via-background to-quaternary/10" />
			</div>
		</section>
	);
}
