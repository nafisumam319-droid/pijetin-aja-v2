"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const items = [
  { href: "/terapis", label: "Antrian" },
  { href: "/terapis/layanan", label: "Layanan" },
  { href: "/terapis/riwayat", label: "Riwayat" },
];

export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    try {
      const response = await fetch("/api/therapist/login", { method: "DELETE" });
      if (response.ok) router.push("/terapis/login");
    } catch (error) {
      console.error("Failed to log out", error);
    }
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 backdrop-blur">
      <div className="mx-auto grid h-16 max-w-[720px] grid-cols-4 items-center px-2">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex h-full items-center justify-center text-xs font-semibold no-underline ${
              pathname === item.href ? "text-teal" : "text-muted"
            }`}
          >
            {item.label}
          </Link>
        ))}
        <button onClick={logout} className="h-full border-0 bg-transparent text-xs font-semibold text-muted">
          Keluar
        </button>
      </div>
    </nav>
  );
}
