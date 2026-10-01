"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "../../lib/auth-client";

// Wrap login/signup content with this to redirect an already-signed-in
// user to /dashboard instead of showing them the form again.
export function GuestGuard({ children }) {
	const { data: session, isPending } = useSession();
	const router = useRouter();

	useEffect(() => {
		if (!isPending && session) {
			router.replace("/dashboard");
		}
	}, [isPending, session, router]);

	if (isPending) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-[#0f0e17] text-sm text-secondary">
				Loading…
			</div>
		);
	}

	if (session) return null;

	return children;
}
