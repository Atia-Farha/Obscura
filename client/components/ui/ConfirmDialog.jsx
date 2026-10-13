'use client';

import Modal from './Modal';

export default function ConfirmDialog({ open, title = 'Are you sure?', description, confirmLabel = 'Confirm', cancelLabel = 'Cancel', destructive = false, onConfirm, onCancel }) {
	return (
		<Modal open={open} onClose={onCancel} title={title} ariaLabel={title}>
			{description && <p className="text-[13px] leading-relaxed text-secondary">{description}</p>}

			<div className="mt-6 flex justify-end gap-2">
				<button type="button" onClick={onCancel} className="btn-secondary hover:!border-tertiary/40 hover:!text-tertiary [&_svg]:hover:!text-tertiary">
					{cancelLabel}
				</button>
				<button type="button" onClick={onConfirm} className={destructive ? 'flex h-10 items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/15 px-5 text-[13px] font-semibold text-red-400 transition-all duration-500 hover:bg-red-500/25 active:scale-[0.98]' : 'btn-primary'}>
					{confirmLabel}
				</button>
			</div>
		</Modal>
	);
}
