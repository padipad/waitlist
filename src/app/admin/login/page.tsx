"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Logo } from "@/components/Logo";
import { Alert } from "@/components/ui";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(null);
    const { error } = await authClient.signIn.email({ email, password });
    setBusy(false);
    if (error) { setError("Sign-in failed. Check your details."); return; }
    router.push("/admin"); router.refresh();
  }
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4">
      <Logo />
      <h1 className="text-2xl font-bold">Admin sign-in</h1>
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="e">Email</label><input id="e" type="email" autoComplete="username" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label" htmlFor="p">Password</label><input id="p" type="password" autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {error && <Alert>{error}</Alert>}
        <button className="btn btn-primary w-full" disabled={busy || !email || !password}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
