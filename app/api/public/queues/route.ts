import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPracticeDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";

const registrationSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(60),
  phone: z.string().trim().regex(/^(\+62|62|08)[0-9]{8,13}$/, "Format no. HP tidak valid, contoh 08123456789"),
  serviceId: z.string().min(1),
});

function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("62")) return `0${digits.slice(2)}`;
  if (phone.startsWith("+62")) return `0${digits.slice(2)}`;
  return digits;
}

function getIpHash(request: NextRequest) {
  const ipSalt = process.env.IP_SALT;
  if (!ipSalt) throw new Error("IP_SALT is not configured.");
  const forwardedIps = request.headers.get("x-forwarded-for")?.split(",").map((value) => value.trim());
  const ip = request.headers.get("x-real-ip") ?? forwardedIps?.[forwardedIps.length - 1] ?? "unknown";
  return createHash("sha256").update(`${ipSalt}:${ip}`).digest("hex");
}

export async function POST(request: NextRequest) {
  const parsed = registrationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid." }, { status: 422 });
  }

  try {
    const date = getPracticeDate();
    const phone = normalizePhone(parsed.data.phone);
    const ipHash = getIpHash(request);
    const service = await prisma.service.findFirst({ where: { id: parsed.data.serviceId, active: true } });
    if (!service) return NextResponse.json({ message: "Layanan ini sedang tidak tersedia." }, { status: 400 });

    const result = await prisma.$transaction(async (transaction) => {
      const practice = await transaction.practice.findFirst({ where: { date } });
      if (!practice) return { error: "Praktik hari ini belum dibuka", status: 409 as const };

      await transaction.$queryRaw`SELECT "id" FROM "Practice" WHERE "id" = ${practice.id} FOR UPDATE`;
      const lockedPractice = await transaction.practice.findUniqueOrThrow({ where: { id: practice.id } });
      if (!lockedPractice.isOpen) return { error: "Praktik sedang tutup", status: 409 as const };

      const createdSince = new Date(Date.now() - 10 * 60 * 1000);
      const recentFromIp = await transaction.queue.count({
        where: { ipHash, createdAt: { gte: createdSince } },
      });
      if (recentFromIp >= 3) {
        return { error: "Terlalu banyak pendaftaran. Coba lagi beberapa menit lagi.", status: 429 as const };
      }

      const existingPhone = await transaction.queue.findFirst({
        where: {
          practiceId: lockedPractice.id,
          customerPhone: phone,
          status: { in: ["MENUNGGU", "DIPANGGIL", "DILAYANI"] },
        },
      });
      if (existingPhone) return { error: "No. HP ini sudah punya antrian aktif hari ini", status: 409 as const };

      const activeCount = await transaction.queue.count({
        where: { practiceId: lockedPractice.id, status: { not: "DIBATALKAN" } },
      });
      if (activeCount >= lockedPractice.quota) return { error: "Kuota hari ini sudah penuh", status: 409 as const };

      const lastQueue = await transaction.queue.findFirst({
        where: { practiceId: lockedPractice.id },
        orderBy: { number: "desc" },
        select: { number: true },
      });
      const queue = await transaction.queue.create({
        data: {
          practiceId: lockedPractice.id,
          serviceId: service.id,
          number: (lastQueue?.number ?? 0) + 1,
          token: randomBytes(32).toString("base64url"),
          customerName: parsed.data.name,
          customerPhone: phone,
          ipHash,
          serviceName: service.name,
          durationMinutes: service.durationMinutes,
          priceAtBooking: service.price,
        },
        select: { token: true, number: true },
      });
      return { queue };
    });

    if ("error" in result) return NextResponse.json({ message: result.error }, { status: result.status });
    return NextResponse.json(result.queue, { status: 201 });
  } catch (error) {
    console.error("Failed to create queue", error);
    return NextResponse.json({ message: "Antrian tidak dapat dibuat saat ini. Coba lagi nanti." }, { status: 500 });
  }
}
