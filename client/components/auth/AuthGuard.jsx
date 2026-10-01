"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "../../lib/auth-client";

export function AuthGuard({ children }) {
	const { data: session, isPending } = useSession();
	const router = useRouter();
	const pathname = usePathname();

	useEffect(() => {
		if (isPending) return;

		if (!session) {
			router.replace(`/login?redirectTo=${encodeURIComponent(pathname)}`);
			return;
		}

		if (!session.user.emailVerified) {
			router.replace("/verify-email");
		}
	}, [isPending, session, router, pathname]);

	if (isPending) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-[#0f0e17] text-sm text-secondary">
				Loading…
			</div>
		);
	}

	if (!session) return null;

	if (!session.user.emailVerified) return null;

	return children;
}