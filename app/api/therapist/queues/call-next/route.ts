import { NextResponse } from "next/server";
import { getAuthenticatedTherapist } from "@/lib/therapist";
import { getPracticeDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const therapist = await getAuthenticatedTherapist();
  if (!therapist) return NextResponse.json({ message: "Silakan masuk terlebih dahulu." }, { status: 401 });

  try {
    const practice = await prisma.practice.findFirst({ where: { therapistId: therapist.id, date: getPracticeDate() } });
    if (!practice) return NextResponse.json({ message: "Praktik hari ini belum dibuka" }, { status: 409 });
    const called = await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT "id" FROM "Practice" WHERE "id" = ${practice.id} FOR UPDATE`;
      const running = await transaction.queue.findFirst({
        where: { practiceId: practice.id, status: { in: ["DIPANGGIL", "DILAYANI"] } },
      });
      if (running) return { error: "Selesaikan atau lewati antrian yang sedang berjalan dulu", status: 409 as const };

      const next = await transaction.queue.findFirst({
        where: { practiceId: practice.id, status: "MENUNGGU" },
        orderBy: { number: "asc" },
      });
      if (!next) return { error: "Tidak ada antrian yang menunggu", status: 404 as const };
      await transaction.queue.update({ where: { id: next.id }, data: { status: "DIPANGGIL", calledAt: new Date() } });
      return { queue: next };
    });
    if ("error" in called) return NextResponse.json({ message: called.error }, { status: called.status });
    return NextResponse.json({ queue: called.queue });
  } catch (error) {
    console.error("Failed to call next queue", error);
    return NextResponse.json({ message: "Antrian berikutnya tidak dapat dipanggil saat ini." }, { status: 500 });
  }
}
