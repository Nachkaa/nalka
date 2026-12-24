import { notFound } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/** Reads `isAdmin` from the database on every call; anyone else gets a 404. */
export async function requirePlatformAdmin() {
  const session = await auth();
  if (!session?.user?.id) notFound();

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, isAdmin: true },
  });
  if (!user?.isAdmin) notFound();

  return user.id;
}
