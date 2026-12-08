import Image from "next/image";

type FactoryBackgroundProps = {
  /** Intensidade do gradiente escuro à esquerda (home vs login). */
  intensity?: "home" | "login";
  className?: string;
};

/**
 * Fotografia industrial fullscreen — independente dos textos da UI.
 */
export function FactoryBackground({
  intensity = "home",
  className = "",
}: FactoryBackgroundProps) {
  const overlay =
    intensity === "login"
      ? "bg-[linear-gradient(90deg,rgba(20,19,16,0.92)_0%,rgba(20,19,16,0.72)_42%,rgba(20,19,16,0.45)_72%,rgba(20,19,16,0.28)_100%)]"
      : "bg-[linear-gradient(90deg,rgba(20,19,16,0.94)_0%,rgba(20,19,16,0.78)_38%,rgba(20,19,16,0.42)_68%,rgba(20,19,16,0.18)_100%)]";

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <Image
        src="/images/factory-background.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <div className={`absolute inset-0 ${overlay}`} />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,19,16,0.35)_0%,transparent_28%,transparent_72%,rgba(20,19,16,0.55)_100%)]" />
    </div>
  );
}
