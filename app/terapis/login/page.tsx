"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const response = await fetch("/api/therapist/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message ?? "Username atau password salah");
        return;
      }
      router.push("/terapis");
    } catch {
      setError("Login tidak dapat diproses. Periksa koneksi internet lalu coba lagi.");
    }
  }

  return (
    <main className="page-shell">
      <div className="app-frame flex min-h-dvh flex-col">
        <header className="mb-12 min-h-11">
          <Link href="/" className="inline-block py-2 text-xl font-bold tracking-tight text-teal no-underline">pijetin aja</Link>
        </header>
        <section className="mt-10">
          <h1 className="mb-6 text-2xl font-bold">Masuk terapis</h1>
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-semibold">
              Username
              <input value={username} onChange={(event) => setUsername(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line bg-white px-3 text-base outline-none" autoComplete="username" />
            </label>
            <label className="block text-sm font-semibold">
              Password
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line bg-white px-3 text-base outline-none" autoComplete="current-password" />
            </label>
            {error && <div role="alert" className="text-sm font-medium text-danger">{error}</div>}
            <button type="submit" className="h-12 w-full rounded-xl bg-teal text-sm font-bold text-white">MASUK</button>
          </form>
        </section>
      </div>
    </main>
  );
}
