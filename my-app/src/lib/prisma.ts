import { PrismaPg } from "@prisma/adapter-pg";
import { withAccelerate } from "@prisma/extension-accelerate";
import { PrismaClient } from "@/generated/prisma/client";

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    // Allow Next.js build-time module evaluation even before DATABASE_URL is configured.
    return new PrismaClient({
      accelerateUrl: "prisma+postgres://localhost:51213/?api_key=placeholder",
    });
  }

  const isAccelerateUrl =
    connectionString.startsWith("prisma://") ||
    connectionString.startsWith("prisma+postgres://");

  if (isAccelerateUrl) {
    return new PrismaClient({ accelerateUrl: connectionString }).$extends(
      withAccelerate()
    ) as unknown as PrismaClient;
  }

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
