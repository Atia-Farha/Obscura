'use client';

import Link from 'next/link';
import { Settings as SettingsIcon, Sparkles } from 'lucide-react';

import { getInitials } from '../../lib/text';

export default function UserBadge({ userName, userEmail, tier = 'FREE', isPro = false }) {
	return (
		<div className="rounded-xl border border-quaternary/80 bg-quaternary/20 p-3">
			<div className="flex items-center gap-2.5">
				<div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-tertiary/30 to-tertiary/5 ring-1 ring-tertiary/30">
					<span className="text-[11px] font-semibold text-tertiary">{getInitials(userName)}</span>
				</div>

				<div className="min-w-0 flex-1 leading-tight">
					<p className="truncate text-[12px] font-semibold text-primary">{userName || 'Loading…'}</p>
					<p className="truncate text-[10px] text-secondary">{userEmail}</p>
				</div>

				<Link href="/dashboard/settings" aria-label="Settings" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-secondary transition-colors duration-500 hover:bg-quaternary/60 hover:text-tertiary">
					<SettingsIcon size={13} strokeWidth={1.75} />
				</Link>
			</div>

			<div className="mt-2.5 flex items-center justify-between gap-2 border-t border-quaternary/40 pt-2.5">
				<div className="flex min-w-0 items-center gap-1.5">
					{isPro ? <Sparkles size={11} strokeWidth={2.25} className="shrink-0 text-tertiary" /> : <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-secondary/60" aria-hidden="true" />}
					<span className="truncate text-[11px] font-medium text-secondary">{tier} plan</span>
				</div>
				<Link href="/dashboard/settings?tab=subscription" className="text-[10.5px] font-semibold text-tertiary transition-colors duration-500 hover:text-tertiary/80">
					Manage
				</Link>
			</div>
		</div>
	);
}
