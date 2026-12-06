import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPracticeDate } from "@/lib/date";

export async function GET(request: Request) {
  request.headers.get("accept");
  try {
    const date = getPracticeDate();
    const practice = await prisma.practice.findFirst({
      where: { date },
      include: { queues: { where: { status: { not: "DIBATALKAN" } }, select: { number: true, status: true } } },
    });
    if (!practice) {
      return NextResponse.json({ practice: null, currentNumber: null, usedQuota: 0 });
    }

    return NextResponse.json({
      practice: {
        open: practice.isOpen,
        start: practice.openingTime,
        end: practice.closingTime,
        quota: practice.quota,
      },
      currentNumber: practice.queues.find((queue) => queue.status === "DILAYANI")?.number ?? null,
      usedQuota: practice.queues.length,
    });
  } catch (error) {
    console.error("Failed to load today's practice", error);
    return NextResponse.json({ message: "Status praktik tidak termuat, coba lagi nanti." }, { status: 500 });
  }
}
