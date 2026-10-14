export default function FormError({ children, role = 'alert' }) {
	if (!children) return null;
	return (
		<p role={role} className="mt-1.5 text-[12px] text-red-400">
			{children}
		</p>
	);
}
