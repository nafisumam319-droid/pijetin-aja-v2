import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedTherapist } from "@/lib/therapist";
import { getPracticeDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };
const actionSchema = z.object({ action: z.enum(["mulai", "selesai", "lewati", "pulihkan", "batalkan"]) });
const transitions = {
  mulai: { from: "DIPANGGIL", to: "DILAYANI" },
  selesai: { from: "DILAYANI", to: "SELESAI" },
  lewati: { from: "DIPANGGIL", to: "DILEWATI" },
  pulihkan: { from: "DILEWATI", to: "MENUNGGU" },
  batalkan: { from: "MENUNGGU", to: "DIBATALKAN" },
} as const;

export async function PATCH(request: Request, { params }: RouteContext) {
  const therapist = await getAuthenticatedTherapist();
  if (!therapist) return NextResponse.json({ message: "Silakan masuk terlebih dahulu." }, { status: 401 });

  const { id } = await params;
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Aksi antrian tidak valid." }, { status: 422 });
  const transition = transitions[parsed.data.action];

  try {
    const queue = await prisma.queue.findFirst({
      where: { id, practice: { therapistId: therapist.id, date: getPracticeDate() } },
    });
    if (!queue) return NextResponse.json({ message: "Antrian tidak ditemukan" }, { status: 404 });
    if (queue.status !== transition.from) {
      return NextResponse.json({ message: `Status tidak bisa berubah dari ${queue.status} ke ${transition.to}` }, { status: 409 });
    }
    if (parsed.data.action === "pulihkan") {
      const activePhone = await prisma.queue.findFirst({
        where: {
          practiceId: queue.practiceId,
          customerPhone: queue.customerPhone,
          status: { in: ["MENUNGGU", "DIPANGGIL", "DILAYANI"] },
          NOT: { id: queue.id },
        },
      });
      if (activePhone) return NextResponse.json({ message: "No. HP ini sudah punya antrian aktif hari ini" }, { status: 409 });
    }

    const updated = await prisma.queue.updateMany({
      where: { id, status: transition.from },
      data: {
        status: transition.to,
        ...(transition.to === "SELESAI" ? { completedAt: new Date() } : {}),
      },
    });
    if (updated.count === 0) {
      return NextResponse.json({ message: "Antrian sudah diperbarui. Muat ulang daftar dan coba lagi." }, { status: 409 });
    }
    return NextResponse.json({ message: "Status antrian diperbarui" });
  } catch (error) {
    console.error("Failed to update queue status", error);
    return NextResponse.json({ message: "Status antrian tidak dapat diperbarui saat ini." }, { status: 500 });
  }
}
