
import { NextRequest, NextResponse } from 'next/server';

const API =
  process.env.IQA_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:4000/api/v1';

const ADMIN_ROLES = [
  'SUPER_ADMIN',
  'SCHOOL_ADMIN',
  'EXAM_OFFICER',
  'TEACHER',
];

async function verifySession(request: NextRequest) {
  const session = request.cookies.get('iqa_session')?.value;

  if (!session) {
    return { valid: false, unavailable: false, role: null };
  }

  try {
    const response = await fetch(`${API}/auth/me`, {
      method: 'GET',
      headers: {
        Cookie: `iqa_session=${encodeURIComponent(session)}`,
      },
      cache: 'no-store',
    });

    if (response.status === 401 || response.status === 403) {
      return { valid: false, unavailable: false, role: null };
    }

    if (!response.ok) {
      return { valid: false, unavailable: true, role: null };
    }

    const data = await response.json();

    return {
      valid: true,
      unavailable: false,
      role: data.user?.role ?? null,
    };
  } catch {
    return { valid: false, unavailable: true, role: null };
  }
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const session = request.cookies.get('iqa_session')?.value;

  // No session: only the central login page is accessible.
  if (!session) {
    if (pathname === '/') {
      return NextResponse.next();
    }

    return NextResponse.redirect(new URL('/', request.url));
  }

  const result = await verifySession(request);

  // Do not grant access if the authentication API is unavailable.
  if (result.unavailable) {
    return new NextResponse(
      'IQA authentication service is temporarily unavailable. Please try again shortly.',
      { status: 503 }
    );
  }

  // Invalid or expired session.
  if (!result.valid) {
    const response = pathname === '/'
      ? NextResponse.next()
      : NextResponse.redirect(new URL('/', request.url));

    response.cookies.delete('iqa_session');

    return response;
  }

  const role = result.role;

  let destination: string;

  if (ADMIN_ROLES.includes(role)) {
    destination = '/admin';
  } else if (role === 'STUDENT') {
    destination = '/student';
  } else {
    const response = NextResponse.redirect(new URL('/', request.url));
    response.cookies.delete('iqa_session');
    return response;
  }

  // Logged-in user visiting the central login page.
  if (pathname === '/') {
    return NextResponse.redirect(new URL(destination, request.url));
  }

  // Prevent users from entering the wrong portal.
  if (
    pathname.startsWith('/admin') &&
    destination !== '/admin'
  ) {
    return NextResponse.redirect(new URL(destination, request.url));
  }

  if (
    pathname.startsWith('/student') &&
    destination !== '/student'
  ) {
    return NextResponse.redirect(new URL(destination, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/admin/:path*',
    '/student/:path*',
  ],
};
