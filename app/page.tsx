"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

type Practice = { open: boolean; start: string; end: string; quota: number };
type Service = { id: string; name: string; durationMinutes: number; price: number };

export default function Home() {
  const router = useRouter();
  const [practice, setPractice] = useState<Practice | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [usedQuota, setUsedQuota] = useState(0);
  const [currentNumber, setCurrentNumber] = useState<number | null>(null);
  const [serviceId, setServiceId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadPractice = async () => {
      try {
        const response = await fetch("/api/public/practice/today", { cache: "no-store" });
        if (!response.ok) throw new Error("Status praktik tidak termuat, coba lagi nanti.");
        const data = await response.json();
        if (!active) return;
        setPractice(data.practice);
        setUsedQuota(data.usedQuota);
        setCurrentNumber(data.currentNumber);
      } catch {
        if (active) setError("Status praktik tidak termuat, coba lagi nanti.");
      } finally {
        if (active) setLoading(false);
      }
    };
    const loadServices = async () => {
      try {
        const response = await fetch("/api/public/services", { cache: "no-store" });
        if (!response.ok) throw new Error("Layanan tidak dapat dimuat.");
        const data = await response.json();
        if (!active) return;
        setServices(data.services);
        setServiceId((current) => current || data.services[0]?.id || "");
      } catch {
        if (active) setError("Layanan tidak dapat dimuat, coba lagi nanti.");
      }
    };
    void loadPractice();
    void loadServices();
    const timer = window.setInterval(loadPractice, 10000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (name.trim().length < 2) return setError("Nama minimal 2 karakter");
    if (!/^(\+62|62|08)[0-9]{8,13}$/.test(phone)) return setError("Format no. HP tidak valid, contoh 08123456789");
    if (!practice?.open) return setError(practice ? "Praktik sedang tutup" : "Praktik hari ini belum dibuka");
    if (!serviceId) return setError("Layanan sedang tidak tersedia");

    try {
      const response = await fetch("/api/public/queues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, serviceId }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message ?? "Antrian tidak dapat dibuat saat ini.");
        return;
      }
      router.push(`/antrian/${data.token}`);
    } catch {
      setError("Antrian tidak dapat dibuat. Periksa koneksi internet lalu coba lagi.");
    }
  }

  return (
    <main className="page-shell">
      <div className="app-frame">
        <header className="sticky top-0 z-20 -mx-[18px] mb-6 flex min-h-11 items-center border-b border-line/60 bg-paper/95 px-[18px] py-3 backdrop-blur">
          <Link href="/" className="text-xl font-bold tracking-tight text-teal no-underline">pijetin aja</Link>
        </header>

        <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_8px_28px_rgba(31,42,40,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="m-0 text-sm font-semibold">Status praktik hari ini</p>
              <p className="mt-2 mb-0 text-sm text-muted">
                {loading ? "Memuat..." : practice ? `${practice.start} - ${practice.end} WIB` : "Jam praktik belum tersedia"}
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${practice?.open ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#F3F4F6] text-[#4B5563]"}`}>
              {loading ? "MEMUAT" : practice?.open ? "BUKA" : "TUTUP"}
            </span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-line px-4 py-3">
              <strong className="block text-2xl text-teal">{currentNumber ?? "-"}</strong>
              <span className="text-xs text-muted">Sedang dilayani</span>
            </div>
            <div className="rounded-xl border border-line px-4 py-3">
              <strong className="block text-2xl text-teal">{practice ? Math.max(practice.quota - usedQuota, 0) : "-"}</strong>
              <span className="text-xs text-muted">Sisa kuota</span>
            </div>
          </div>
        </section>

        <section className="mt-5">
          <h1 className="mb-4 text-xl font-bold">Ambil nomor antrian</h1>
          {!loading && !practice && <p className="mb-4 rounded-xl border border-line bg-white px-4 py-3 text-sm text-muted">Praktik hari ini belum dibuka.</p>}
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-semibold">
              Nama
              <input value={name} onChange={(event) => setName(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line bg-white px-3 text-base outline-none" placeholder="Nama lengkap" autoComplete="name" />
            </label>
            <label className="block text-sm font-semibold">
              No. HP
              <input value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line bg-white px-3 text-base outline-none" placeholder="08123456789" inputMode="tel" autoComplete="tel" />
            </label>
            <label className="block text-sm font-semibold">
              Layanan
              <select value={serviceId} onChange={(event) => setServiceId(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line bg-white px-3 text-base outline-none" disabled={!services.length}>
                {services.length ? services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} - {service.durationMinutes} menit - Rp{service.price.toLocaleString("id-ID")}
                  </option>
                )) : <option value="">Memuat layanan...</option>}
              </select>
            </label>
            {error && <div role="alert" className="rounded-xl border border-[#F1CACA] bg-[#FFF6F6] px-4 py-3 text-sm font-medium text-danger">{error}</div>}
            <button type="submit" disabled={loading || !practice?.open || !services.length} className="h-12 w-full rounded-xl bg-teal text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">AMBIL NOMOR</button>
          </form>
          <p className="mt-4 text-center text-xs text-muted">Data dianonimkan otomatis setelah 30 hari.</p>
        </section>
      </div>
    </main>
  );
}
