import Image from "next/image";
import Link from "next/link";

type FactoryBrandProps = {
  href?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
};

/**
 * Logo oficial DC Pães + identificação FACTORY OS (Industrial Premium).
 */
export function FactoryBrand({
  href = "/",
  size = "md",
  className = "",
}: FactoryBrandProps) {
  const logoH = size === "lg" ? "h-12 sm:h-14" : size === "sm" ? "h-8" : "h-10 sm:h-11";
  const label =
    size === "lg"
      ? "text-[11px] sm:text-xs"
      : size === "sm"
        ? "text-[10px]"
        : "text-[10px] sm:text-[11px]";

  const content = (
    <span className={`inline-flex items-center gap-3 sm:gap-4 ${className}`}>
      <Image
        src="/brand/logomarca-white.png"
        alt="DC Pães"
        width={368}
        height={490}
        className={`${logoH} w-auto shrink-0 object-contain`}
        priority
      />
      <span
        aria-hidden
        className="hidden h-8 w-px bg-white/30 sm:block sm:h-10"
      />
      <span
        className={`font-display font-semibold uppercase tracking-[0.22em] text-[#D8B985] ${label}`}
      >
        Factory OS
      </span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex transition-opacity duration-150 hover:opacity-90">
      {content}
    </Link>
  );
}
