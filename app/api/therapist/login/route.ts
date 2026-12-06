import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { clearSession, createSession } from "@/lib/session";

const credentialsSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = credentialsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Username atau password salah" }, { status: 401 });

  try {
    const therapist = await prisma.therapist.findUnique({ where: { username: parsed.data.username } });
    const valid = therapist ? await compare(parsed.data.password, therapist.passwordHash) : false;
    if (!therapist || !valid) {
      return NextResponse.json({ message: "Username atau password salah" }, { status: 401 });
    }

    await createSession(therapist.id);
    return NextResponse.json({ message: "Berhasil masuk" });
  } catch (error) {
    console.error("Therapist login failed", error);
    return NextResponse.json({ message: "Login tidak dapat diproses saat ini." }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    await clearSession();
    return NextResponse.json({ message: "Berhasil keluar" });
  } catch (error) {
    console.error("Therapist logout failed", error);
    return NextResponse.json({ message: "Logout tidak dapat diproses saat ini." }, { status: 500 });
  }
}
