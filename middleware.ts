// middleware.ts
import { NextResponse, type NextRequest } from 'next/server';

/* ===== CORS helpers (para /api) ===== */
function getAllowedOrigin(req: NextRequest): string {
  const env = process.env.CORS_ORIGINS?.split(',').map(s => s.trim()).filter(Boolean) || [];
  const reqOrigin = req.headers.get('origin') || '';
  if (env.length === 0) return reqOrigin || 'http://localhost:3000';
  return env.includes(reqOrigin) ? reqOrigin : env[0];
}

function withCors(req: NextRequest, res: NextResponse) {
  const origin = getAllowedOrigin(req);
  res.headers.set('Access-Control-Allow-Origin', origin);
  res.headers.set('Access-Control-Allow-Credentials', 'true');
  res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.headers.set(
    'Access-Control-Allow-Headers',
    req.headers.get('access-control-request-headers') || 'Content-Type, Authorization'
  );
  res.headers.set('Vary', 'Origin');
  return res;
}

/* ===== Guard de páginas ===== */
function isProtectedPath(pathname: string) {
  return pathname.startsWith('/dashboard');
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // CORS para /api
  if (pathname.startsWith('/api')) {
    if (req.method === 'OPTIONS') return withCors(req, new NextResponse(null, { status: 204 }));
    return withCors(req, NextResponse.next());
  }

  // Protege páginas: só checa SE o cookie existe
  if (isProtectedPath(pathname)) {
    const token = req.cookies.get('auth_token')?.value;
    if (!token) {
      const url = new URL('/auth', req.url);
      url.searchParams.set('from', pathname);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*', '/dashboard/:path*'],
};

