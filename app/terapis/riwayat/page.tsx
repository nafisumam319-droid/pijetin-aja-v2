"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

type DailySummary = { date: string; customers: number; revenue: number };
type Summary = { customers: number; revenue: number; daily: DailySummary[] };

export default function HistoryPage() {
  const router = useRouter();
  const [month, setMonth] = useState("");
  const [summary, setSummary] = useState<Summary>({ customers: 0, revenue: 0, daily: [] });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const url = month
          ? `/api/therapist/history?month=${encodeURIComponent(month)}`
          : "/api/therapist/history";
        const response = await fetch(url, { cache: "no-store" });
        if (response.status === 401) {
          router.push("/terapis/login");
          return;
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.message ?? "Rekap tidak dapat dimuat.");
        if (active) {
          setSummary(data);
          if (!month) setMonth(data.month);
          setError("");
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Rekap tidak dapat dimuat.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [month, router]);

  return (
    <main className="page-shell">
      <div className="app-frame wide-frame pb-24">
        <header className="mb-5 flex min-h-11 items-center"><h1 className="m-0 text-xl font-bold text-teal">pijetin aja <span className="ml-2 text-base text-ink">Riwayat dan rekap</span></h1></header>
        <label className="block text-sm font-semibold">
          Bulan
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line bg-white px-3 text-base" />
        </label>
        <section className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-line bg-white p-4">
            <strong className="block text-3xl text-teal">{summary.customers}</strong>
            <span className="mt-1 block text-xs text-muted">Pelanggan selesai</span>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4">
            <strong className="block text-xl text-teal">Rp {summary.revenue.toLocaleString("id-ID")}</strong>
            <span className="mt-1 block text-xs text-muted">Pendapatan</span>
          </div>
        </section>
        {error && <div role="alert" className="mt-4 rounded-xl bg-[#FFF6F6] px-4 py-3 text-sm font-semibold text-danger">{error}</div>}
        <section className="mt-5 overflow-hidden rounded-2xl border border-line bg-white">
          <div className="grid grid-cols-[1fr_90px_110px] bg-[#F5F6F2] px-4 py-3 text-xs font-bold text-muted">
            <span>Tanggal</span><span>Pelanggan</span><span>Pendapatan</span>
          </div>
          {loading ? (
            <p className="px-5 py-10 text-center text-sm text-muted">Memuat rekap...</p>
          ) : summary.daily.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">Belum ada layanan selesai pada bulan ini.</p>
          ) : summary.daily.map((day) => (
            <div key={day.date} className="grid grid-cols-[1fr_90px_110px] border-t border-line px-4 py-4 text-sm">
              <span>{day.date}</span><strong>{day.customers}</strong><strong>Rp {day.revenue.toLocaleString("id-ID")}</strong>
            </div>
          ))}
        </section>
      </div>
      <BottomNav />
    </main>
  );
}
