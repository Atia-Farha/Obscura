'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

export default function BackButton({ className = '', fallback = '/', label = 'Back' }) {
	const router = useRouter();

	function handleBack() {
		// If there's history to pop, go back. Otherwise fall back to a safe page.
		if (typeof window !== 'undefined' && window.history.length > 1) {
			router.back();
		} else {
			router.push(fallback);
		}
	}

	return (
		<button type="button" onClick={handleBack} aria-label={label} className={`inline-flex items-center gap-1.5 text-[12px] font-medium text-secondary transition-colors duration-500 hover:text-tertiary ${className}`}>
			<ArrowLeft size={14} strokeWidth={2} />
			<span>{label}</span>
		</button>
	);
}
