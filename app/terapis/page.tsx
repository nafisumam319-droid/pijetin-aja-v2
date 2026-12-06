"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import BottomNav from "@/components/BottomNav";

type QueueItem = {
  id: string;
  number: number;
  customerName: string;
  serviceName: string;
  durationMinutes: number;
  status: "MENUNGGU" | "DIPANGGIL" | "DILAYANI" | "SELESAI" | "DILEWATI" | "DIBATALKAN";
};

type Practice = { open: boolean; start: string; end: string; quota: number } | null;

const statusStyle: Record<string, string> = {
  MENUNGGU: "bg-[#FEF3C7] text-[#92400E]",
  DIPANGGIL: "bg-[#DBEAFE] text-[#1E40AF]",
  DILAYANI: "bg-[#DCFCE7] text-[#166534]",
  SELESAI: "bg-[#F3F4F6] text-[#4B5563]",
  DILEWATI: "bg-[#F3F4F6] text-[#4B5563]",
  DIBATALKAN: "bg-[#FEE2E2] text-[#991B1B]",
};

export default function DashboardPage() {
  const router = useRouter();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [practice, setPractice] = useState<Practice>(null);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/therapist/queues", { cache: "no-store" });
        if (response.status === 401) {
          router.push("/terapis/login");
          return;
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.message ?? "Daftar antrian tidak dapat dimuat.");
        if (!active) return;
        setQueue(data.queues);
        setPractice(data.practice ? {
          open: data.practice.isOpen,
          start: data.practice.openingTime,
          end: data.practice.closingTime,
          quota: data.practice.quota,
        } : null);
        setNotice("");
      } catch (error) {
        if (active) setNotice(error instanceof Error ? error.message : "Daftar antrian tidak dapat dimuat.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [router]);

  async function refreshQueues() {
    const response = await fetch("/api/therapist/queues", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? "Daftar antrian tidak dapat dimuat.");
    setQueue(data.queues);
    setPractice(data.practice ? {
      open: data.practice.isOpen,
      start: data.practice.openingTime,
      end: data.practice.closingTime,
      quota: data.practice.quota,
    } : null);
  }

  async function callNext() {
    try {
      const response = await fetch("/api/therapist/queues/call-next", { method: "POST" });
      const data = await response.json();
      if (!response.ok) return setNotice(data.message ?? "Antrian berikutnya tidak dapat dipanggil.");
      await refreshQueues();
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Antrian berikutnya tidak dapat dipanggil.");
    }
  }

  async function action(item: QueueItem, actionName: string) {
    try {
      const response = await fetch(`/api/therapist/queues/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: actionName }),
      });
      const data = await response.json();
      if (!response.ok) return setNotice(data.message ?? "Status antrian tidak dapat diperbarui.");
      await refreshQueues();
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Status antrian tidak dapat diperbarui.");
    }
  }

  async function togglePractice() {
    const updated = {
      open: !practice?.open,
      start: practice?.start ?? "08:00",
      end: practice?.end ?? "17:00",
      quota: practice?.quota ?? 20,
    };
    try {
      const response = await fetch("/api/therapist/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      const data = await response.json();
      if (!response.ok) return setNotice(data.message ?? "Pengaturan praktik tidak dapat disimpan.");
      setPractice({
        open: data.practice.isOpen,
        start: data.practice.openingTime,
        end: data.practice.closingTime,
        quota: data.practice.quota,
      });
      setNotice(updated.open ? "Praktik dibuka" : "Praktik ditutup. Pendaftaran baru ditolak, sisa antrian tetap dilayani.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Pengaturan praktik tidak dapat disimpan.");
    }
  }

  const usedQuota = queue.filter((item) => item.status !== "DIBATALKAN").length;
  const waiting = queue.filter((item) => item.status === "MENUNGGU").length;
  const running = queue.filter((item) => ["DIPANGGIL", "DILAYANI"].includes(item.status)).length;
  const finished = queue.filter((item) => item.status === "SELESAI").length;

  return (
    <main className="page-shell">
      <div className="app-frame wide-frame pb-24">
        <header className="mb-5 flex min-h-11 items-center justify-between">
          <Link href="/terapis" className="text-xl font-bold tracking-tight text-teal no-underline">pijetin aja</Link>
          <span className="text-xs font-semibold text-muted">Dashboard - Hari ini</span>
        </header>

        <section className="rounded-2xl border border-line bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="m-0 text-sm font-semibold">Praktik {practice?.open ? "buka" : "tutup"}</p>
              <p className="mt-1 mb-0 text-xs text-muted">Kuota {practice?.quota ?? 20}, sisa {Math.max((practice?.quota ?? 20) - usedQuota, 0)}</p>
            </div>
            <button onClick={togglePractice} className="min-h-11 rounded-xl border border-line px-3 text-xs font-bold text-ink">
              {practice?.open ? "Tutup praktik" : "Buka praktik"}
            </button>
          </div>
        </section>

        <section className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-line bg-white px-3 py-3 text-center"><strong className="text-xl text-[#92400E]">{waiting}</strong><p className="mt-1 mb-0 text-xs text-muted">Menunggu</p></div>
          <div className="rounded-xl border border-line bg-white px-3 py-3 text-center"><strong className="text-xl text-[#1E40AF]">{running}</strong><p className="mt-1 mb-0 text-xs text-muted">Berjalan</p></div>
          <div className="rounded-xl border border-line bg-white px-3 py-3 text-center"><strong className="text-xl text-teal">{finished}</strong><p className="mt-1 mb-0 text-xs text-muted">Selesai</p></div>
        </section>

        {notice && <div role="alert" className="mt-4 rounded-xl bg-[#FFF6F6] px-4 py-3 text-sm font-medium text-danger">{notice}</div>}

        <button onClick={callNext} className="mt-4 h-12 w-full rounded-xl bg-teal text-sm font-bold text-white">PANGGIL BERIKUTNYA</button>

        <section className="mt-5">
          <h2 className="mb-3 text-base font-bold">Daftar antrian</h2>
          {loading ? (
            <div className="rounded-2xl border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">Memuat daftar antrian...</div>
          ) : queue.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">Belum ada antrian hari ini.</div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-white">
              {[...queue].sort((a, b) => a.number - b.number).map((item) => (
                <div key={item.id} className="flex items-center gap-3 border-b border-line px-4 py-4 last:border-b-0">
                  <strong className="w-8 text-xl text-teal">{item.number}</strong>
                  <div className="min-w-0 flex-1">
                    <p className="m-0 truncate text-sm font-bold">{item.customerName}</p>
                    <p className="mt-1 mb-0 truncate text-xs text-muted">{item.serviceName}</p>
                  </div>
                  <div className="flex max-w-[150px] flex-col items-end gap-2">
                    <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${statusStyle[item.status]}`}>{item.status}</span>
                    {item.status === "DIPANGGIL" && (
                      <div className="flex gap-1">
                        <button onClick={() => action(item, "mulai")} className="min-h-11 rounded-lg bg-teal px-2 text-xs font-bold text-white">Mulai</button>
                        <button onClick={() => action(item, "lewati")} className="min-h-11 rounded-lg border border-[#E8BEBE] px-2 text-xs font-bold text-danger">Lewati</button>
                      </div>
                    )}
                    {item.status === "DILAYANI" && <button onClick={() => action(item, "selesai")} className="min-h-11 rounded-lg bg-teal px-3 text-xs font-bold text-white">Selesai</button>}
                    {item.status === "MENUNGGU" && <button onClick={() => action(item, "batalkan")} className="min-h-11 rounded-lg border border-[#E8BEBE] px-2 text-xs font-bold text-danger">Batalkan</button>}
                    {item.status === "DILEWATI" && <button onClick={() => action(item, "pulihkan")} className="min-h-11 rounded-lg border border-[#D6C77A] px-2 text-xs font-bold text-[#7A6414]">Pulihkan</button>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      <BottomNav />
    </main>
  );
}
