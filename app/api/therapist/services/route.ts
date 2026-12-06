import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedTherapist } from "@/lib/therapist";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  name: z.string().trim().min(2).max(60),
  durationMinutes: z.number().int().min(5).max(480),
  price: z.number().int().min(0),
});

const updateSchema = createSchema.extend({
  id: z.string().min(1),
  active: z.boolean(),
});

export async function GET() {
  const therapist = await getAuthenticatedTherapist();
  if (!therapist) return NextResponse.json({ message: "Silakan masuk terlebih dahulu." }, { status: 401 });

  try {
    const services = await prisma.service.findMany({ orderBy: { name: "asc" } });
    return NextResponse.json({ services });
  } catch (error) {
    console.error("Failed to load therapist services", error);
    return NextResponse.json({ message: "Layanan tidak dapat dimuat saat ini." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const therapist = await getAuthenticatedTherapist();
  if (!therapist) return NextResponse.json({ message: "Silakan masuk terlebih dahulu." }, { status: 401 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0]?.message ?? "Data layanan tidak valid." }, { status: 422 });

  try {
    const service = await prisma.service.create({ data: parsed.data });
    return NextResponse.json({ service }, { status: 201 });
  } catch (error) {
    console.error("Failed to create therapist service", error);
    return NextResponse.json({ message: "Layanan tidak dapat disimpan. Pastikan nama layanan belum digunakan." }, { status: 409 });
  }
}

export async function PATCH(request: Request) {
  const therapist = await getAuthenticatedTherapist();
  if (!therapist) return NextResponse.json({ message: "Silakan masuk terlebih dahulu." }, { status: 401 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0]?.message ?? "Data layanan tidak valid." }, { status: 422 });

  try {
    const { id, ...data } = parsed.data;
    const service = await prisma.service.update({ where: { id }, data });
    return NextResponse.json({ service });
  } catch (error) {
    console.error("Failed to update therapist service", error);
    return NextResponse.json({ message: "Layanan tidak dapat diperbarui." }, { status: 409 });
  }
}
