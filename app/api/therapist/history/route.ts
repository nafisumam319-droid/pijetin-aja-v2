import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedTherapist } from "@/lib/therapist";
import { prisma } from "@/lib/prisma";
import { getJakartaMonthKey } from "@/lib/date";

export async function GET(request: NextRequest) {
  const therapist = await getAuthenticatedTherapist();
  if (!therapist) return NextResponse.json({ message: "Silakan masuk terlebih dahulu." }, { status: 401 });

  const month = request.nextUrl.searchParams.get("month") ?? getJakartaMonthKey();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return NextResponse.json({ message: "Format bulan harus YYYY-MM." }, { status: 422 });
  }

  try {
    const [year, monthNumber] = month.split("-").map(Number);
    const nextMonth = monthNumber === 12 ? `${year + 1}-01` : `${year}-${String(monthNumber + 1).padStart(2, "0")}`;
    const start = new Date(`${month}-01T00:00:00+07:00`);
    const end = new Date(`${nextMonth}-01T00:00:00+07:00`);
    const queues = await prisma.queue.findMany({
      where: {
        status: "SELESAI",
        completedAt: { gte: start, lt: end },
        practice: { therapistId: therapist.id },
      },
      select: { priceAtBooking: true, completedAt: true },
      orderBy: { completedAt: "desc" },
    });

    const daily = new Map<string, { customers: number; revenue: number }>();
    for (const queue of queues) {
      if (!queue.completedAt) continue;
      const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(queue.completedAt);
      const summary = daily.get(date) ?? { customers: 0, revenue: 0 };
      summary.customers += 1;
      summary.revenue += queue.priceAtBooking;
      daily.set(date, summary);
    }

    return NextResponse.json({
      customers: queues.length,
      revenue: queues.reduce((total, queue) => total + queue.priceAtBooking, 0),
      daily: Array.from(daily, ([date, totals]) => ({ date, ...totals })),
      month,
    });
  } catch (error) {
    console.error("Failed to load therapist history", error);
    return NextResponse.json({ message: "Rekap tidak dapat dimuat saat ini." }, { status: 500 });
  }
}
