import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  request.headers.get("accept");
  try {
    const services = await prisma.service.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, durationMinutes: true, price: true },
    });
    return NextResponse.json({ services });
  } catch (error) {
    console.error("Failed to load public services", error);
    return NextResponse.json({ message: "Layanan tidak dapat dimuat saat ini." }, { status: 500 });
  }
}
