import Logo from '../ui/Logo';

export default function AuthShell({ children, className = '' }) {
	return (
		<div className="flex min-h-screen flex-col bg-background">
			<header className="flex h-16 items-center px-6 sm:px-8">
				<Logo size="lg" />
			</header>

			<main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-12">
				<div className={`w-full max-w-[360px] text-center ${className}`}>{children}</div>
			</main>
		</div>
	);
}

export function AuthShellHeading({ title, description }) {
	return (
		<div>
			<h1 className="text-[20px] font-semibold tracking-[-0.01em] text-primary">{title}</h1>
			{description && <p className="mt-1.5 text-[13px] text-secondary">{description}</p>}
		</div>
	);
}
