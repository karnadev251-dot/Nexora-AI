import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger";
  loading?: boolean;
};

const styles = {
  primary: "nx-button-primary",
  secondary: "rounded-[var(--nx-radius-md)] border border-[var(--nx-sage)] bg-white px-5 py-3 hover:bg-[var(--nx-mint)]",
  danger: "rounded-[var(--nx-radius-md)] bg-[var(--nx-danger)] px-5 py-3 text-white",
};

export function Button({ variant = "primary", loading, disabled, children, className = "", type = "button", ...rest }: Props) {
  return (
    <button type={type} disabled={disabled || loading} aria-busy={loading} className={`${styles[variant]} min-h-11 disabled:opacity-50 ${className}`} {...rest}>
      {loading ? "Please wait…" : children}
    </button>
  );
}
