import { NextRequest, NextResponse } from 'next/server';
import { legacyToolRedirect } from './lib/tools/legacy-redirect';

export function proxy(request: NextRequest) {
  const destination = legacyToolRedirect(request.nextUrl);
  return destination ? NextResponse.redirect(destination) : NextResponse.next();
}

export const config = { matcher: ['/tools/:slug'] };
