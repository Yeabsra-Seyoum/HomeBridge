import type { NextRequest } from 'next/server';

// Request handling awaits the backend role-cookie contract.
export function proxy(_request: NextRequest) {}

export const config = { matcher: [] };
