import { NextResponse, type NextRequest } from "next/server";

import { REQUEST_PATH_HEADER } from "@/features/auth/routes";

/**
 * Transmet le chemin demandé aux layouts, qui ne le connaissent pas. Sans lui, un invité
 * déconnecté qui ouvre le lien d'un événement perd sa destination après la connexion.
 * Aucune autorisation ici : elle reste dans les layouts, pages et actions.
 */
export function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(REQUEST_PATH_HEADER, request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/event/:path*", "/profile/:path*"] };
