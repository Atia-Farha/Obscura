import { Loader2 } from 'lucide-react';

const SIZES = {
	sm: 'h-3 w-3',
	md: 'h-4 w-4',
	lg: 'h-5 w-5',
	xl: 'h-6 w-6',
};

export default function Spinner({ size = 'md', className = '' }) {
	const px = SIZES[size] ?? SIZES.md;
	return <Loader2 className={`${px} animate-spin text-tertiary ${className}`} aria-hidden="true" />;
}
