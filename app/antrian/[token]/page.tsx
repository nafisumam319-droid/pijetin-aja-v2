import QueueStatus from "@/components/QueueStatus";

export const instant = false;

export default async function StatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <QueueStatus token={token} />;
}
