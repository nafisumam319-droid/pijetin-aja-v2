import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedTherapist } from "@/lib/therapist";
import { getPracticeDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";

const practiceSchema = z.object({
  open: z.boolean(),
  start: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  end: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  quota: z.number().int().min(1).max(200),
}).refine((value) => value.end > value.start, { message: "Jam tutup harus setelah jam buka" });

export async function POST(request: Request) {
  const therapist = await getAuthenticatedTherapist();
  if (!therapist) return NextResponse.json({ message: "Silakan masuk terlebih dahulu." }, { status: 401 });

  const parsed = practiceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0]?.message ?? "Data praktik tidak valid." }, { status: 422 });

  try {
    const practice = await prisma.practice.upsert({
      where: { therapistId_date: { therapistId: therapist.id, date: getPracticeDate() } },
      update: {
        isOpen: parsed.data.open,
        openingTime: parsed.data.start,
        closingTime: parsed.data.end,
        quota: parsed.data.quota,
      },
      create: {
        therapistId: therapist.id,
        date: getPracticeDate(),
        isOpen: parsed.data.open,
        openingTime: parsed.data.start,
        closingTime: parsed.data.end,
        quota: parsed.data.quota,
      },
    });
    return NextResponse.json({ practice });
  } catch (error) {
    console.error("Failed to update practice", error);
    return NextResponse.json({ message: "Pengaturan praktik tidak dapat disimpan saat ini." }, { status: 500 });
  }
}
