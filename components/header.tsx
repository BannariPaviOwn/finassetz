"use client";

import { site } from "@/lib/site";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const links = [
  ["Home", "/#markets"],
  ["About", "/#about"],
  ["Services", "/#services"],
  ["Leadership", "/#leadership"],
  ["Rates", "/#rates"],
  ["Blogs", "/blogs"],
  ["Contact", "/#contact"],
] as const;

function sectionId(href: string) {
  const hash = href.indexOf("#");
  return hash >= 0 ? href.slice(hash + 1) : "";
}

export function Header() {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(onHome ? "markets" : "");

  useEffect(() => {
    if (!onHome) {
      setCurrent("");
      return;
    }

    const nodes = links
      .map(([, href]) => sectionId(href))
      .filter(Boolean)
      .map((id) => document.getElementById(id))
      .filter((node): node is HTMLElement => node != null);

    const update = () => {
      const line = Math.min(window.innerHeight * 0.35, 280);
      let active = "markets";
      for (const node of nodes) {
        if (node.getBoundingClientRect().top <= line) active = node.id;
      }
      setCurrent(active);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [onHome]);

  function isActive(href: string) {
    if (href === "/blogs") return pathname === "/blogs" || pathname.startsWith("/blogs/");
    if (!onHome) return false;
    return current === sectionId(href);
  }

  return (
    <header className="header">
      <a className="brand" href={onHome ? "#top" : "/"}>
        <img className="brand-mark" src="/mark.png" alt="" />
        <span>
          <strong>FinAssetZ</strong>
          <small>Investment Services</small>
        </span>
      </a>
      <nav className="nav-desktop" aria-label="Primary">
        {links.map(([label, href]) => (
          <a key={href} href={href} className={isActive(href) ? "is-on" : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <div className="header-actions">
        <a className="btn btn-ink" href={site.login} target="_blank" rel="noopener noreferrer">
          Client Portal
        </a>
        <button
          className="menu-btn"
          type="button"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          <span />
          <span />
        </button>
      </div>
      {open ? (
        <nav className="nav-panel" aria-label="Mobile">
          {links.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
          <a href={site.login} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
            Client Portal
          </a>
        </nav>
      ) : null}
    </header>
  );
}
