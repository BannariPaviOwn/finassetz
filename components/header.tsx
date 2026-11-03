"use client";

import { site } from "@/lib/site";
import { useEffect, useState } from "react";

const links = [
  ["Markets", "#markets"],
  ["Rates", "#rates"],
  ["About", "#about"],
  ["Services", "#services"],
  ["Leadership", "#leadership"],
  ["Contact", "#contact"],
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("markets");

  useEffect(() => {
    const nodes = links
      .map(([, href]) => document.getElementById(href.slice(1)))
      .filter((node): node is HTMLElement => node != null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setCurrent(visible.target.id);
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: [0.1, 0.4] },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <header className="header">
      <a className="brand" href="#top">
        <img className="brand-mark" src="/mark.png" alt="" />
        <span>
          <strong>FinAssetZ</strong>
          <small>Investment Services</small>
        </span>
      </a>
      <nav className="nav-desktop" aria-label="Primary">
        {links.map(([label, href]) => (
          <a key={href} href={href} className={current === href.slice(1) ? "is-on" : undefined}>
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
