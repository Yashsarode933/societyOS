import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // No locale redirection - auth routes are at /(auth) without locale structure
  return NextResponse.next();
}

export const config = {
  matcher: [],
};
