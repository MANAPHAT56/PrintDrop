import { type NextRequest, NextResponse } from 'next/server';
import { cookieOptions, googleOn, localPath, OAUTH, startGoogle } from '@/lib/auth';

export async function GET(request: NextRequest) {
  if (!googleOn) return new NextResponse(null, { status: 404 });
  const { verifier, url } = await startGoogle(), r = NextResponse.redirect(url);
  r.cookies.set(OAUTH, JSON.stringify([verifier, localPath(request.nextUrl.searchParams.get('next') ?? '/')]), cookieOptions(600, '/auth'));
  return r;
}
