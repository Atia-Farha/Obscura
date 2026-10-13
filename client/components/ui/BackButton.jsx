'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

export default function BackButton({ className = '', href = '/', label = 'Home' }) {
	const router = useRouter();

	function handleClick() {
		router.push(href);
	}

	return (
		<button type="button" onClick={handleClick} aria-label={label} className={`inline-flex items-center gap-1.5 text-[12px] font-medium text-secondary transition-colors duration-500 hover:text-tertiary ${className}`}>
			<ArrowLeft size={14} strokeWidth={2} />
			<span>{label}</span>
		</button>
	);
}
