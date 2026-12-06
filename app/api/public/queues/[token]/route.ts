import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPracticeDate } from "@/lib/date";

type RouteContext = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { token } = await params;
  try {
    const queue = await prisma.queue.findUnique({
      where: { token },
      select: {
        id: true,
        number: true,
        customerName: true,
        serviceName: true,
        durationMinutes: true,
        status: true,
        practice: {
          select: {
            date: true,
            queues: {
              orderBy: { number: "asc" },
              select: { number: true, status: true, durationMinutes: true },
            },
          },
        },
      },
    });
    if (!queue || queue.practice.date.getTime() !== getPracticeDate().getTime()) {
      return NextResponse.json({ message: "Antrian tidak ditemukan" }, { status: 404 });
    }

    const activeAhead = queue.practice.queues.filter(
      (item) => item.number < queue.number && ["MENUNGGU", "DIPANGGIL", "DILAYANI"].includes(item.status),
    );
    const running = queue.practice.queues.find((item) => item.status === "DILAYANI");
    const waitMinutes = activeAhead.reduce((total, item) => total + item.durationMinutes, 0);

    return NextResponse.json({
      id: queue.id,
      number: queue.number,
      name: queue.customerName,
      service: `${queue.serviceName} - ${queue.durationMinutes} menit`,
      status: queue.status,
      currentNumber: running?.number ?? null,
      peopleAhead: activeAhead.length,
      waitMinutes,
    });
  } catch (error) {
    console.error("Failed to load queue status", error);
    return NextResponse.json({ message: "Status antrian tidak dapat dimuat saat ini." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { token } = await params;
  try {
    const queue = await prisma.queue.findUnique({ where: { token }, include: { practice: { select: { date: true } } } });
    if (!queue) return NextResponse.json({ message: "Antrian tidak ditemukan" }, { status: 404 });
    if (queue.practice.date.getTime() !== getPracticeDate().getTime()) {
      return NextResponse.json({ message: "Antrian tidak ditemukan" }, { status: 404 });
    }
    if (queue.status !== "MENUNGGU") {
      return NextResponse.json({ message: "Antrian hanya bisa dibatalkan saat masih menunggu" }, { status: 409 });
    }
    const updated = await prisma.queue.updateMany({
      where: { id: queue.id, status: "MENUNGGU" },
      data: { status: "DIBATALKAN" },
    });
    if (updated.count === 0) {
      return NextResponse.json({ message: "Antrian hanya bisa dibatalkan saat masih menunggu" }, { status: 409 });
    }
    return NextResponse.json({ message: "Antrian dibatalkan" });
  } catch (error) {
    console.error("Failed to cancel queue", error);
    return NextResponse.json({ message: "Antrian tidak dapat dibatalkan saat ini." }, { status: 500 });
  }
}
