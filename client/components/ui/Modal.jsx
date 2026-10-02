'use client';

import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';

export default function Modal({ open, onClose, title, description, ariaLabel, children }) {
	const dialogRef = useRef(null);

	useEffect(() => {
		if (!open) return undefined;

		const handleKeyDown = (event) => {
			if (event.key === 'Escape') {
				onClose?.();
			}
		};

		document.addEventListener('keydown', handleKeyDown);

		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';

		dialogRef.current?.focus();

		return () => {
			document.removeEventListener('keydown', handleKeyDown);
			document.body.style.overflow = previousOverflow;
		};
	}, [open, onClose]);

	if (!open) return null;

	return (
		<div
			className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
			onClick={(event) => {
				if (event.target === event.currentTarget) {
					onClose?.();
				}
			}}>
			<div ref={dialogRef} role="dialog" aria-modal="true" aria-label={ariaLabel ?? title} tabIndex={-1} className="relative w-full max-w-[400px] rounded-2xl border border-quaternary/80 bg-background p-6 shadow-xl outline-none">
				<button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 text-secondary transition duration-500 hover:text-primary">
					<X size={17} />
				</button>

				{(title || description) && (
					<div className="mb-5 pr-6">
						{title && <h2 className="font-bricolage text-[20px] font-bold text-primary sm:text-[22px]">{title}</h2>}
						{description && <p className="mt-1 text-[12px] text-secondary sm:text-[13px]">{description}</p>}
					</div>
				)}

				{children}
			</div>
		</div>
	);
}
