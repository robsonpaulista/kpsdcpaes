import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "gold" | "bronze";

type FactoryPrimaryButtonProps = {
  children: ReactNode;
  href?: string;
  variant?: Variant;
  showArrow?: boolean;
  fullWidth?: boolean;
  className?: string;
  type?: ButtonHTMLAttributes<HTMLButtonElement>["type"];
  disabled?: boolean;
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
};

const variantClass: Record<Variant, string> = {
  gold: "bg-[#D8B985] text-[#141310] hover:brightness-105",
  bronze: "bg-[#B99460] text-[#141310] hover:brightness-105",
};

/**
 * CTA Industrial Premium — dourado (home) ou bronze (login).
 */
export function FactoryPrimaryButton({
  children,
  href,
  variant = "gold",
  showArrow = false,
  fullWidth = false,
  className = "",
  type = "button",
  disabled,
  onClick,
}: FactoryPrimaryButtonProps) {
  const classes = [
    "inline-flex h-[54px] items-center justify-center gap-2 rounded-[10px] px-7",
    "font-ui text-[15px] font-semibold tracking-tight",
    "transition-[filter,opacity,transform] duration-150",
    "disabled:cursor-not-allowed disabled:opacity-50",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99460]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141310]",
    variantClass[variant],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const body = (
    <>
      <span>{children}</span>
      {showArrow ? <ArrowRight className="size-4 shrink-0" strokeWidth={2.25} aria-hidden /> : null}
    </>
  );

  if (href) {
    if (disabled) {
      return (
        <span className={`${classes} pointer-events-none opacity-50`} aria-disabled>
          {body}
        </span>
      );
    }
    return (
      <Link href={href} className={classes}>
        {body}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} disabled={disabled} onClick={onClick}>
      {body}
    </button>
  );
}
