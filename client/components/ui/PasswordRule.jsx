export default function PasswordRule({ valid, children }) {
	return (
		<div className="flex items-center gap-2 text-[11px] text-secondary sm:text-[12px]">
			<span className={`h-2.5 w-2.5 shrink-0 rounded-full border transition-colors duration-200 ${valid ? 'border-tertiary bg-tertiary' : 'border-secondary/40 bg-transparent'}`} />
			<span className={valid ? 'text-primary' : ''}>{children}</span>
		</div>
	);
}
