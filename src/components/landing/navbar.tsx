"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const links = [["Features", "/#features"], ["How it works", "/#how"], ["FAQ", "/#faq"]];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="nx-sidebar sticky top-0 z-20">
      <nav aria-label="Main" className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
        <Link href="/" onClick={close} className="mr-auto flex items-center gap-2 font-bold">
          <Image src="/logo.png" alt="" width={36} height={36} /> NEXORA AI
        </Link>
        <button type="button" className="min-h-11 px-2 md:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"}
        </button>
        <div id="menu" className={`${open ? "flex" : "hidden"} w-full flex-col gap-3 md:flex md:w-auto md:flex-row md:items-center`}>
          {links.map(([label, href]) => <Link key={href} href={href} onClick={close}>{label}</Link>)}
          <Link href="/login" onClick={close}>Log in</Link>
          <Link href="/signup" onClick={close} className="rounded-[var(--nx-radius-md)] bg-[var(--nx-gold)] px-4 py-2 font-semibold text-[var(--nx-forest)]">Sign up</Link>
        </div>
      </nav>
    </header>
  );
}
