import type { ButtonHTMLAttributes, PropsWithChildren } from "react";

type ButtonProps = PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "gold" | "quiet" | "outline" }>;

export function Button({ variant = "gold", className = "", children, ...props }: ButtonProps) {
  return <button className={`mw-button mw-button--${variant} ${className}`.trim()} {...props}>{children}</button>;
}
