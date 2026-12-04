import type { ReactNode } from "react";

/** Centered card for the admin sign-in and first-time setup pages. */
export function AdminAuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[380px] rounded-2xl border border-border bg-white p-7">
        <h1 className="font-display text-xl font-semibold text-foreground">{title}</h1>
        <p className="mb-6 mt-1 text-[13px] text-muted">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
