"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

type Service = { id: string; name: string; durationMinutes: number; price: number; active: boolean };

export default function ServicesPage() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [name, setName] = useState("");
  const [minutes, setMinutes] = useState("");
  const [price, setPrice] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/therapist/services", { cache: "no-store" });
        if (response.status === 401) {
          router.push("/terapis/login");
          return;
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.message ?? "Layanan tidak dapat dimuat.");
        if (active) setServices(data.services);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Layanan tidak dapat dimuat.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [router]);

  function update(id: string, patch: Partial<Service>) {
    setServices((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  }

  async function save(service: Service) {
    setNotice("");
    setError("");
    try {
      const response = await fetch("/api/therapist/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: service.id,
          name: service.name,
          durationMinutes: Number(service.durationMinutes),
          price: Number(service.price),
          active: service.active,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Layanan tidak dapat disimpan.");
      update(service.id, data.service);
      setNotice("Layanan disimpan");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Layanan tidak dapat disimpan.");
    }
  }

  async function add(event: FormEvent) {
    event.preventDefault();
    setNotice("");
    setError("");
    try {
      const response = await fetch("/api/therapist/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, durationMinutes: Number(minutes), price: Number(price) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Layanan tidak dapat disimpan.");
      setServices((current) => [...current, data.service]);
      setName("");
      setMinutes("");
      setPrice("");
      setNotice("Layanan disimpan");
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : "Layanan tidak dapat disimpan.");
    }
  }

  return (
    <main className="page-shell">
      <div className="app-frame wide-frame pb-24">
        <header className="mb-5 flex min-h-11 items-center"><h1 className="m-0 text-xl font-bold text-teal">pijetin aja <span className="ml-2 text-base text-ink">Kelola layanan</span></h1></header>
        {loading ? (
          <div className="rounded-2xl border border-line bg-white px-5 py-10 text-center text-sm text-muted">Memuat layanan...</div>
        ) : services.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-muted">Belum ada layanan. Tambahkan layanan pertama.</div>
        ) : (
          <section className="overflow-hidden rounded-2xl border border-line bg-white">
            {services.map((service) => (
              <div key={service.id} className="grid grid-cols-[1fr_58px_88px_48px] items-end gap-2 border-b border-line px-3 py-4 last:border-b-0">
                <label className="text-xs font-semibold text-muted">Layanan<input value={service.name} onChange={(event) => update(service.id, { name: event.target.value })} className="mt-1 h-11 w-full rounded-lg border border-line px-2 text-sm text-ink" /></label>
                <label className="text-xs font-semibold text-muted">Menit<input type="number" value={service.durationMinutes} onChange={(event) => update(service.id, { durationMinutes: Number(event.target.value) })} className="mt-1 h-11 w-full rounded-lg border border-line px-2 text-sm text-ink" /></label>
                <label className="text-xs font-semibold text-muted">Harga<input type="number" value={service.price} onChange={(event) => update(service.id, { price: Number(event.target.value) })} className="mt-1 h-11 w-full rounded-lg border border-line px-2 text-sm text-ink" /></label>
                <label className="flex h-11 items-center justify-center"><input type="checkbox" checked={service.active} onChange={(event) => update(service.id, { active: event.target.checked })} className="h-5 w-5 accent-teal" aria-label={`Aktif ${service.name}`} /></label>
                <button onClick={() => void save(service)} className="col-start-4 h-11 rounded-lg bg-teal text-xs font-bold text-white">Simpan</button>
              </div>
            ))}
          </section>
        )}

        <section className="mt-6 rounded-2xl border border-line bg-white p-5">
          <h2 className="mb-4 text-base font-bold">Tambah layanan</h2>
          <form onSubmit={add} className="space-y-4">
            <label className="block text-sm font-semibold">Nama layanan<input value={name} onChange={(event) => setName(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line px-3" /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-semibold">Durasi (menit)<input type="number" value={minutes} onChange={(event) => setMinutes(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line px-3" /></label>
              <label className="text-sm font-semibold">Harga (Rp)<input type="number" value={price} onChange={(event) => setPrice(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line px-3" /></label>
            </div>
            <button type="submit" className="h-12 w-full rounded-xl bg-teal text-sm font-bold text-white">TAMBAH LAYANAN</button>
          </form>
        </section>
        {error && <div role="alert" className="mt-4 rounded-xl bg-[#FFF6F6] px-4 py-3 text-center text-sm font-semibold text-danger">{error}</div>}
        {notice && <div role="status" className="mt-4 rounded-xl bg-[#DCFCE7] px-4 py-3 text-center text-sm font-semibold text-[#166534]">{notice}</div>}
      </div>
      <BottomNav />
    </main>
  );
}
