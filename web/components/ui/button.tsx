import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import { cx } from "./cx";
import styles from "./button.module.css";

export type ButtonVariant = "ink" | "ghost" | "link";
export type ButtonSize = "md" | "sm";

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
};

type ButtonProps = Common &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
    /** Work in flight. Uses aria-disabled, not disabled, so focus stays on the button. */
    pending?: boolean;
    /** Words shown while pending. Stacked over the label so the button keeps its width. */
    pendingLabel?: string;
  };

function Inner({ children, pending, pendingLabel }: { children: ReactNode; pending?: boolean; pendingLabel?: string }) {
  return (
    <span className={styles.stack}>
      <span className={styles.label} data-hidden={pending || undefined} aria-hidden={pending && pendingLabel ? true : undefined}>
        {children}
      </span>
      {pending ? (
        <span className={styles.pending}>
          <span className={styles.dots} aria-hidden="true" />
          {pendingLabel}
        </span>
      ) : null}
    </span>
  );
}

export function Button({
  variant = "ink",
  size = "md",
  pending = false,
  pendingLabel,
  type = "button",
  className,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (pending || rest["aria-disabled"] === true || rest["aria-disabled"] === "true") {
      e.preventDefault();
      return;
    }
    onClick?.(e);
  };
  return (
    <button
      {...rest}
      type={type}
      className={cx(styles.button, styles[variant], size === "sm" && styles.sm, className)}
      data-variant={variant}
      data-press=""
      aria-disabled={pending ? true : rest["aria-disabled"]}
      aria-busy={pending || undefined}
      onClick={handleClick}
    >
      <Inner pending={pending} pendingLabel={pendingLabel}>
        {children}
      </Inner>
    </button>
  );
}

type ButtonLinkProps = Common & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "href"> & { href: string };

/** Same look as Button, for navigation. Uses next/link for internal routes. */
export function ButtonLink({ variant = "ink", size = "md", href, className, children, ...rest }: ButtonLinkProps) {
  const classes = cx(styles.button, styles[variant], size === "sm" && styles.sm, className);
  const external = /^(https?:)?\/\//.test(href) || href.startsWith("mailto:");
  if (external) {
    return (
      <a {...rest} href={href} className={classes} data-variant={variant} data-press="">
        <Inner>{children}</Inner>
      </a>
    );
  }
  return (
    <Link {...rest} href={href} className={classes} data-variant={variant} data-press="">
      <Inner>{children}</Inner>
    </Link>
  );
}
