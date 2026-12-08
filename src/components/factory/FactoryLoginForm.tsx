"use client";

import { type FormEvent, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { FactoryPrimaryButton } from "@/components/factory/FactoryPrimaryButton";
import {
  getFirebaseAuth,
  getFirebaseStatus,
  isFirebaseConfigured,
} from "@/lib/firebase/client";

/**
 * Formulário de login Industrial Premium.
 * Preserva o fluxo de autenticação; sem credenciais públicas.
 */
export function FactoryLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = useMemo(() => {
    const raw = searchParams.get("next") || "/app";
    return raw.startsWith("/") ? raw : "/app";
  }, [searchParams]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const status = getFirebaseStatus();

  function mapAuthError(err: unknown): string {
    const message = err instanceof Error ? err.message : "Falha ao entrar";
    if (
      message.includes("invalid-credential") ||
      message.includes("wrong-password")
    ) {
      return "E-mail ou senha inválidos.";
    }
    if (message.includes("user-not-found")) {
      return "Usuário não encontrado.";
    }
    if (message.includes("too-many-requests")) {
      return "Muitas tentativas. Aguarde e tente de novo.";
    }
    if (message.includes("operation-not-allowed")) {
      return "Autenticação por e-mail/senha indisponível. Contate o administrador.";
    }
    return message;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isFirebaseConfigured()) {
      setError("Ambiente de autenticação não configurado.");
      return;
    }
    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      if (auth.currentUser?.isAnonymous) {
        await signOut(auth);
      }
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.replace(nextPath);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  const fieldClass =
    "h-[52px] w-full rounded-[10px] border border-[#D9D5CE] bg-white pl-11 pr-3 text-[15px] text-[#141310] outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-[#A19E96] focus:border-[#B99460] focus:shadow-[0_0_0_3px_rgba(185,148,96,0.28)]";

  return (
    <div>
      <p className="font-display text-[12px] font-semibold uppercase tracking-[0.18em] text-[#B99460]">
        Acesso corporativo
      </p>
      <h2 className="font-display mt-3 text-[2rem] font-extrabold tracking-tight text-[#141310] sm:text-[2.15rem]">
        Entrar
      </h2>
      <p className="mt-2 text-[15px] text-[#5A564E]">
        Acesse o ambiente de produção.
      </p>

      {status === "missing_config" ? (
        <p className="mt-8 text-sm font-medium text-[#DC2626]" role="alert">
          Ambiente de autenticação não configurado. Contate o administrador.
        </p>
      ) : (
        <form className="mt-8 space-y-5" onSubmit={(e) => void handleSubmit(e)}>
          <label className="block text-[13px] font-medium text-[#23211D]">
            E-mail
            <span className="relative mt-1.5 block">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-[#A19E96]"
                strokeWidth={1.75}
                aria-hidden
              />
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Seu e-mail corporativo"
                className={fieldClass}
                aria-invalid={error ? true : undefined}
              />
            </span>
          </label>

          <label className="block text-[13px] font-medium text-[#23211D]">
            Senha
            <span className="relative mt-1.5 block">
              <LockKeyhole
                className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-[#A19E96]"
                strokeWidth={1.75}
                aria-hidden
              />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite sua senha"
                className={`${fieldClass} pr-12`}
                aria-invalid={error ? true : undefined}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-[#A19E96] transition-colors duration-150 hover:bg-[#F0EEE9] hover:text-[#23211D]"
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? (
                  <EyeOff className="size-[18px]" strokeWidth={1.75} />
                ) : (
                  <Eye className="size-[18px]" strokeWidth={1.75} />
                )}
              </button>
            </span>
          </label>

          {error ? (
            <p className="text-sm font-medium text-[#DC2626]" role="alert">
              {error}
            </p>
          ) : null}

          <FactoryPrimaryButton
            type="submit"
            variant="bronze"
            fullWidth
            disabled={busy}
          >
            {busy ? "Acessando…" : "Acessar sistema"}
          </FactoryPrimaryButton>
        </form>
      )}
    </div>
  );
}
