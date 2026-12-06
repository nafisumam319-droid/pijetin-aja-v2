"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type QueueItem = {
  id: string;
  number: number;
  name: string;
  service: string;
  status: "MENUNGGU" | "DIPANGGIL" | "DILAYANI" | "SELESAI" | "DILEWATI" | "DIBATALKAN";
  currentNumber: number | null;
  peopleAhead: number;
  waitMinutes: number;
};

const statusStyle: Record<string, string> = {
  MENUNGGU: "bg-[#FEF3C7] text-[#92400E]",
  DIPANGGIL: "bg-[#DBEAFE] text-[#1E40AF]",
  DILAYANI: "bg-[#DCFCE7] text-[#166534]",
  SELESAI: "bg-[#F3F4F6] text-[#4B5563]",
  DILEWATI: "bg-[#F3F4F6] text-[#4B5563]",
  DIBATALKAN: "bg-[#FEE2E2] text-[#991B1B]",
};

export default function QueueStatus({ token }: { token: string }) {
  const [item, setItem] = useState<QueueItem | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch(`/api/public/queues/${encodeURIComponent(token)}`, { cache: "no-store" });
        if (response.status === 404) {
          if (active) setItem(null);
        } else if (!response.ok) {
          throw new Error("Status antrian tidak dapat dimuat saat ini.");
        } else {
          const data = await response.json();
          if (active) {
            setItem(data);
            setError("");
          }
        }
      } catch {
        if (active) setError("Status antrian tidak dapat dimuat saat ini. Coba lagi nanti.");
      } finally {
        if (active) setLoaded(true);
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [token]);

  async function cancelQueue() {
    if (!item || item.status !== "MENUNGGU") return;
    if (!window.confirm("Yakin ingin membatalkan antrian?")) return;
    try {
      const response = await fetch(`/api/public/queues/${encodeURIComponent(token)}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message ?? "Antrian tidak dapat dibatalkan.");
        return;
      }
      setItem({ ...item, status: "DIBATALKAN" });
      setCancelled(true);
      setError("");
    } catch {
      setError("Antrian tidak dapat dibatalkan. Periksa koneksi internet lalu coba lagi.");
    }
  }

  if (!loaded) {
    return <main className="page-shell"><div className="app-frame py-10">Memuat antrian Anda...</div></main>;
  }

  if (!item && error) {
    return (
      <main className="page-shell">
        <div className="app-frame">
          <Link href="/" className="inline-block py-3 text-xl font-bold tracking-tight text-teal no-underline">pijetin aja</Link>
          <section className="mt-20 rounded-2xl border border-line bg-white p-6 text-center">
            <h1 className="text-xl font-bold">Antrian belum dapat dimuat</h1>
            <p role="alert" className="mt-2 text-sm text-danger">{error}</p>
            <Link href="/" className="mt-5 inline-flex h-12 items-center justify-center rounded-xl bg-teal px-5 text-sm font-bold text-white no-underline">Kembali ke beranda</Link>
          </section>
        </div>
      </main>
    );
  }

  if (!item) {
    return (
      <main className="page-shell">
        <div className="app-frame">
          <Link href="/" className="inline-block py-3 text-xl font-bold tracking-tight text-teal no-underline">pijetin aja</Link>
          <section className="mt-20 rounded-2xl border border-line bg-white p-6 text-center">
            <h1 className="text-xl font-bold">Halaman 404</h1>
            <p className="mt-2 text-sm text-muted">Antrian tidak ditemukan</p>
            <Link href="/" className="mt-5 inline-flex h-12 items-center justify-center rounded-xl bg-teal px-5 text-sm font-bold text-white no-underline">Kembali ke beranda</Link>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <div className="app-frame">
        <header className="mb-6 min-h-11">
          <Link href="/" className="inline-block py-2 text-xl font-bold tracking-tight text-teal no-underline">pijetin aja</Link>
        </header>
        <section className="text-center">
          <p className="m-0 text-sm font-semibold">Nomor antrian Anda</p>
          <strong className="mt-3 block text-7xl leading-none text-teal">{item.number}</strong>
          <span className={`mt-4 inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusStyle[item.status]}`}>{item.status}</span>
        </section>
        <section className="mt-7 divide-y divide-line rounded-2xl border border-line bg-white">
          <div className="flex justify-between px-5 py-4 text-sm"><span className="text-muted">Sedang dilayani</span><strong>{item.currentNumber ? `No. ${item.currentNumber}` : "-"}</strong></div>
          <div className="flex justify-between px-5 py-4 text-sm"><span className="text-muted">Antrian di depan Anda</span><strong>{item.peopleAhead}</strong></div>
          <div className="flex justify-between px-5 py-4 text-sm"><span className="text-muted">Perkiraan tunggu</span><strong>sekitar {item.waitMinutes} menit</strong></div>
          <div className="flex justify-between px-5 py-4 text-sm"><span className="text-muted">Layanan</span><strong className="max-w-[220px] text-right">{item.service}</strong></div>
        </section>
        {item.status === "MENUNGGU" && (
          <button onClick={cancelQueue} className="mt-5 h-12 w-full rounded-xl border border-[#E8BEBE] bg-white text-sm font-bold text-danger">BATALKAN ANTRIAN</button>
        )}
        {error && <div role="alert" className="mt-4 rounded-xl bg-[#FFF6F6] px-4 py-3 text-center text-sm font-semibold text-danger">{error}</div>}
        {cancelled && <div role="status" className="mt-4 rounded-xl bg-[#FEE2E2] px-4 py-3 text-center text-sm font-semibold text-danger">Antrian dibatalkan</div>}
        <p className="mt-5 text-center text-xs leading-5 text-muted">Halaman diperbarui otomatis.<br />Simpan link ini untuk kembali.</p>
      </div>
    </main>
  );
}
