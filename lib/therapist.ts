import { getSessionTherapistId } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function getAuthenticatedTherapist() {
  const therapistId = await getSessionTherapistId();
  if (!therapistId) return null;
  return prisma.therapist.findUnique({ where: { id: therapistId } });
}
