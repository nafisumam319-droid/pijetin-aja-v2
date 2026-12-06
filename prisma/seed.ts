import { hash } from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const username = process.env.THERAPIST_USERNAME;
  const password = process.env.THERAPIST_PASSWORD;

  if (!username || !password || password.length < 12) {
    throw new Error("Set THERAPIST_USERNAME and a THERAPIST_PASSWORD of at least 12 characters.");
  }

  const passwordHash = await hash(password, 12);
  await prisma.therapist.upsert({
    where: { username },
    update: { passwordHash },
    create: { username, name: "Terapis", passwordHash },
  });

  await prisma.service.createMany({
    data: [
      { name: "Pijat urut", durationMinutes: 60, price: 80000 },
      { name: "Pijat refleksi", durationMinutes: 45, price: 60000 },
    ],
    skipDuplicates: true,
  });
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
