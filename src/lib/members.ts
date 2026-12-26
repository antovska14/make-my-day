import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";

export async function listMembers() {
  return db
    .select({ id: user.id, name: user.name, email: user.email, role: user.role })
    .from(user)
    .orderBy(asc(user.createdAt));
}

export async function findMember(id: string) {
  const [row] = await db.select({ id: user.id, name: user.name }).from(user).where(eq(user.id, id)).limit(1);
  return row ?? null;
}
