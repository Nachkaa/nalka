import { ReactNode } from "react";
import { auth } from "@/auth";
import { getAuthEntryUrl, REQUEST_PATH_HEADER } from "@/features/auth/routes";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { noIndexMetadata } from "@/lib/seo";

export const metadata = noIndexMetadata;

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user) {
    const path = (await headers()).get(REQUEST_PATH_HEADER);
    redirect(getAuthEntryUrl(path ?? undefined));
  }
  return <>{children}</>;
}
