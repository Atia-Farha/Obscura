'use client';

import { useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { FileText, UploadCloud, X } from 'lucide-react';
import { formatBytes } from '../../lib/format';

function makeId() {
	return `f_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export default function FileDropzone({ files = [], onAdd, onRemove, maxBytes }) {
	const inputRef = useRef(null);
	const inputId = useId();
	const [dragActive, setDragActive] = useState(false);

	const totalSize = files.reduce((sum, f) => sum + (f.size || 0), 0);
	const percent = Math.min(100, (totalSize / maxBytes) * 100);

	const openPicker = () => inputRef.current?.click();

	const handleFiles = (incomingList) => {
		if (!incomingList || incomingList.length === 0) return;

		const incoming = Array.from(incomingList);
		const accepted = [];
		const rejectedLocal = [];

		let running = totalSize;

		for (const file of incoming) {
			if (running + file.size > maxBytes) {
				rejectedLocal.push({
					name: file.name,
					size: file.size,
					reason: `Exceeds 250 MB limit (file is ${formatBytes(file.size)})`,
				});
				continue;
			}
			accepted.push({
				id: makeId(),
				name: file.name,
				size: file.size,
				file,
			});
			running += file.size;
		}

		if (accepted.length > 0) {
			onAdd?.(accepted);
		}

		if (rejectedLocal.length > 0) {
			const first = rejectedLocal[0];
			const extra = rejectedLocal.length > 1 ? ` (+${rejectedLocal.length - 1} more)` : '';
			toast.error(`${first.name} — ${first.reason}${extra}`);
		}
	};

	const handleInputChange = (event) => {
		handleFiles(event.target.files);
		event.target.value = '';
	};

	const handleDragOver = (event) => {
		event.preventDefault();
		event.stopPropagation();
		if (!dragActive) setDragActive(true);
	};

	const handleDragLeave = (event) => {
		event.preventDefault();
		event.stopPropagation();
		setDragActive(false);
	};

	const handleDrop = (event) => {
		event.preventDefault();
		event.stopPropagation();
		setDragActive(false);
		handleFiles(event.dataTransfer?.files);
	};

	return (
		<div className="space-y-4">
			{/* Drop zone */}
			<div
				role="button"
				tabIndex={0}
				onClick={openPicker}
				onKeyDown={(event) => {
					if (event.key === 'Enter' || event.key === ' ') {
						event.preventDefault();
						openPicker();
					}
				}}
				onDragOver={handleDragOver}
				onDragEnter={handleDragOver}
				onDragLeave={handleDragLeave}
				onDrop={handleDrop}
				className={`
          group
          relative
          cursor-pointer
          overflow-hidden
          rounded-xl
          border-2
          border-dashed
          px-6
          py-12
          text-center
          transition-all
          duration-200
          ${dragActive ? 'border-tertiary bg-tertiary/8 shadow-[0_0_0_4px_rgba(242,174,112,0.08)]' : 'border-quaternary/80 bg-quaternary/15 hover:border-tertiary/50 hover:bg-quaternary/25'}
        `}>
				<input ref={inputRef} id={inputId} type="file" multiple className="sr-only" onChange={handleInputChange} />

				{/* Soft radial accent behind icon */}
				<div
					aria-hidden="true"
					className={`
            pointer-events-none
            absolute
            left-1/2
            top-8
            h-32
            w-32
            -translate-x-1/2
            rounded-full
            bg-tertiary/15
            blur-2xl
            transition-opacity
            duration-300
            ${dragActive ? 'opacity-100' : 'opacity-60 group-hover:opacity-90'}
          `}
				/>

				<div className="relative flex flex-col items-center gap-4">
					<div
						className={`
              relative
              flex
              h-14
              w-14
              items-center
              justify-center
              rounded-2xl
              border
              transition-all
              duration-200
              ${dragActive ? 'border-tertiary/60 bg-tertiary/15 text-tertiary shadow-[0_0_24px_rgba(242,174,112,0.25)]' : 'border-quaternary bg-quaternary/40 text-secondary group-hover:border-tertiary/40 group-hover:text-tertiary'}
            `}>
						<UploadCloud size={22} strokeWidth={1.5} />
					</div>

					<div className="space-y-1.5">
						<p className="font-bricolage text-[15px] font-semibold tracking-tight text-primary">{dragActive ? 'Release to upload' : 'Drop files or click to browse'}</p>
						<p className="text-[11px] text-secondary sm:text-xs">Any file type · up to 250 MB total</p>
					</div>
				</div>
			</div>

			{/* File list */}
			{files.length > 0 && (
				<ul className="overflow-hidden rounded-xl border border-quaternary/80 bg-quaternary/15">
					{files.map((entry, idx) => (
						<li
							key={entry.id}
							className={`
                group/item
                flex
                items-center
                gap-3
                px-3.5
                py-2.5
                transition-colors
                hover:bg-quaternary/30
                ${idx !== files.length - 1 ? 'border-b border-quaternary/60' : ''}
              `}>
							<div
								className="
                  flex
                  h-9
                  w-9
                  shrink-0
                  items-center
                  justify-center
                  rounded-lg
                  border
                  border-quaternary
                  bg-quaternary/30
                  text-secondary
                  transition-colors
                  group-hover/item:text-primary
                ">
								<FileText size={15} strokeWidth={1.5} />
							</div>

							<div className="min-w-0 flex-1">
								<p className="truncate text-[12.5px] font-medium text-primary sm:text-[13px]">{entry.name}</p>
								<p className="mt-0.5 text-[10.5px] text-secondary sm:text-[11px]">{formatBytes(entry.size)}</p>
							</div>

							<button
								type="button"
								onClick={() => onRemove?.(entry.id)}
								className="
                  flex
                  h-7
                  w-7
                  shrink-0
                  items-center
                  justify-center
                  rounded-md
                  text-secondary
                  opacity-60
                  transition-all
                  hover:bg-quaternary/60
                  hover:text-primary
                  hover:opacity-100
                "
								aria-label={`Remove ${entry.name}`}>
								<X size={14} strokeWidth={1.75} />
							</button>
						</li>
					))}
				</ul>
			)}

			{/* Total size footer */}
			<div className="space-y-2">
				<div className="flex items-center justify-between text-[11px] sm:text-xs">
					<span className="text-secondary">
						Total <span className="font-medium text-primary">{formatBytes(totalSize)}</span>
					</span>
					<span className="text-secondary/70">
						<span className="text-secondary">{Math.round(percent)}%</span> of {formatBytes(maxBytes)}
					</span>
				</div>

				<div className="h-1 w-full overflow-hidden rounded-full bg-quaternary/60">
					<div className="h-full rounded-full bg-gradient-to-r from-tertiary to-tertiary/70 transition-all duration-300" style={{ width: `${Math.min(100, percent)}%` }} />
				</div>
			</div>
		</div>
	);
}
