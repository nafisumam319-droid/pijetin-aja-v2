import { NextResponse } from "next/server";
import { getAuthenticatedTherapist } from "@/lib/therapist";
import { getPracticeDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const therapist = await getAuthenticatedTherapist();
  if (!therapist) return NextResponse.json({ message: "Silakan masuk terlebih dahulu." }, { status: 401 });

  try {
    const practice = await prisma.practice.findFirst({
      where: { therapistId: therapist.id, date: getPracticeDate() },
      select: {
        id: true,
        isOpen: true,
        openingTime: true,
        closingTime: true,
        quota: true,
        queues: {
          orderBy: { number: "asc" },
          select: { id: true, number: true, customerName: true, serviceName: true, durationMinutes: true, status: true },
        },
      },
    });
    return NextResponse.json({ practice, queues: practice?.queues ?? [] });
  } catch (error) {
    console.error("Failed to load therapist queues", error);
    return NextResponse.json({ message: "Daftar antrian tidak dapat dimuat saat ini." }, { status: 500 });
  }
}
