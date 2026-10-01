"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import Logo from "../../components/ui/Logo";
import { authClient, signOut, useSession } from "../../lib/auth-client";

export default function VerifyEmailPage() {
	const { data: session, isPending } = useSession();
	const router = useRouter();
	const [isChecking, setIsChecking] = useState(false);

	useEffect(() => {
		if (!isPending && !session) {
			router.replace("/login");
			return;
		}

		if (!isPending && session?.user?.emailVerified) {
			router.replace("/dashboard");
		}
	}, [isPending, session, router]);

	const handleCheckVerification = async () => {
		setIsChecking(true);

		try {
			const result = await authClient.getSession();

			if (result?.data?.user?.emailVerified) {
				toast.success("Email verified successfully!");
				router.replace("/dashboard");
				return;
			}

			toast.error("Your email is not verified yet.");
		} catch (error) {
			console.error(error);
			toast.error("Could not check verification status.");
		} finally {
			setIsChecking(false);
		}
	};

	const handleLogout = async () => {
		await signOut();
		router.replace("/login");
	};

	if (isPending || !session) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-[#0f0e17] text-sm text-secondary">
				Loading…
			</div>
		);
	}

	if (session.user.emailVerified) {
		return null;
	}

	return (
		<div className="flex min-h-screen items-center justify-center bg-[#0f0e17] px-4">
			<div className="w-full max-w-md">
				<div className="mb-8 flex justify-center">
					<Logo />
				</div>

				<div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
					<h1 className="text-2xl font-semibold text-primary">
						Verify your email
					</h1>

					<p className="mt-3 text-sm leading-6 text-secondary">
						We&apos;ve sent a verification link to
					</p>

					<p className="mt-1 break-all text-sm font-medium text-primary">
						{session.user.email}
					</p>

					<p className="mt-4 text-sm leading-6 text-secondary">
						Please verify your email address before accessing your
						dashboard and other features.
					</p>

					<button
						type="button"
						onClick={handleCheckVerification}
						disabled={isChecking}
						className="mt-6 w-full rounded-lg bg-primary px-4 py-3 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
					>
						{isChecking ? "Checking..." : "I've verified my email"}
					</button>

					<button
						type="button"
						onClick={handleLogout}
						className="mt-3 w-full rounded-lg border border-white/10 px-4 py-3 text-sm font-medium text-primary transition-colors hover:bg-white/5"
					>
						Log out
					</button>
				</div>
			</div>
		</div>
	);
}