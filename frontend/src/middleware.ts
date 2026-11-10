import type { NextRequest } from 'next/server';

// Middleware protection awaits the backend role-cookie contract.
export function middleware(_request: NextRequest) {}

export const config = { matcher: [] };
