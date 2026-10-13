import { NextResponse } from 'next/server';

const PROTECTED_PREFIXES = ['/dashboard'];
const GUEST_ONLY_PREFIXES = ['/login', '/signup', '/reset-password'];

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

function isAuthApiPath(pathname) {
	return pathname.startsWith('/api/auth') || pathname.startsWith('/api/v1');
}

function redirectTo(req, target) {
	const url = req.nextUrl.clone();
	url.pathname = target.pathname;
	url.search = target.search ?? '';
	return NextResponse.redirect(url);
}

async function getSession(req) {
	try {
		const cookieHeader = req.headers.get('cookie');
		const res = await fetch(`${API_BASE_URL}/api/auth/get-session`, {
			headers: cookieHeader ? { cookie: cookieHeader } : {},
			cache: 'no-store',
		});
		if (!res.ok) return null;
		const data = await res.json();
		return data?.user ? data : null;
	} catch {
		return null;
	}
}

export async function proxy(req) {
	const { pathname } = req.nextUrl;

	if (isAuthApiPath(pathname)) return NextResponse.next();

	const needsAuth = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
	const needsGuest = GUEST_ONLY_PREFIXES.some((p) => pathname.startsWith(p));

	if (!needsAuth && !needsGuest) return NextResponse.next();

	const session = await getSession(req);

	if (needsAuth) {
		if (!session) {
			return redirectTo(req, {
				pathname: '/login',
				search: `?redirectTo=${encodeURIComponent(pathname)}`,
			});
		}
		if (!session.user?.emailVerified) {
			return redirectTo(req, { pathname: '/verify-email' });
		}
		return NextResponse.next();
	}

	if (session) {
		if (!session.user?.emailVerified) {
			return redirectTo(req, { pathname: '/verify-email' });
		}
		return redirectTo(req, { pathname: '/dashboard' });
	}
	return NextResponse.next();
}

export const config = {
	matcher: ['/dashboard/:path*', '/login', '/signup', '/reset-password'],
};
