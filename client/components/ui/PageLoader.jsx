import Spinner from './Spinner';

export default function PageLoader({ label = 'Loading…', minHeight = 'min-h-[300px]' }) {
	return (
		<div className={`flex ${minHeight} w-full flex-col items-center justify-center gap-3`}>
			<Spinner size="lg" />
			<p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-secondary">{label}</p>
		</div>
	);
}
