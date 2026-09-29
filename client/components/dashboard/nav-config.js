// Dashboard navigation config
import { FolderClock, LayoutDashboard, Share2 } from 'lucide-react';

export const NAV_ITEMS = [
	{
		href: '/dashboard',
		label: 'Overview',
		icon: LayoutDashboard,
		description: 'Activity at a glance',
		exact: true,
	},
	{
		href: '/dashboard/share',
		label: 'Share',
		icon: Share2,
		description: 'Create a new link',
	},
	{
		href: '/dashboard/shared',
		label: 'Shared',
		icon: FolderClock,
		description: 'Your past links',
	},
];

export function isNavItemActive(pathname, item) {
	if (!pathname) return false;
	if (item.exact) return pathname === item.href;
	return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
