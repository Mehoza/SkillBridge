import type { CSSProperties } from "react";
import Link from "next/link";

const serviceLinks = [
  { href: "/tutoring", label: "Tutoring" },
  { href: "/projects", label: "Projects" },
  { href: "/request-tutoring", label: "Request tutoring" },
  { href: "/request-project", label: "Request project" },
];

const companyLinks = [
  { href: "/about", label: "About" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/contact", label: "Contact" },
];

const legalLinks = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/safety", label: "Safety" },
];

const styles: Record<string, CSSProperties> = {
  footer: {
    borderTop: "1px solid #e5e7eb",
    background: "#ffffff",
    marginTop: "48px",
  },
  shell: {
    width: "min(1120px, calc(100% - 40px))",
    margin: "0 auto",
  },
  main: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: "48px",
    padding: "48px 0 36px",
  },
  brandBlock: {
    flex: "1 1 320px",
    maxWidth: "440px",
  },
  logo: {
    display: "inline-flex",
    color: "#111827",
    fontSize: "20px",
    fontWeight: 800,
    letterSpacing: "-0.04em",
    textDecoration: "none",
  },
  description: {
    margin: "14px 0 0",
    color: "#4b5563",
    fontSize: "14px",
    lineHeight: 1.7,
  },
  columns: {
    display: "flex",
    flex: "1 1 460px",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: "42px",
  },
  column: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    minWidth: "130px",
    gap: "10px",
  },
  columnTitle: {
    margin: "0 0 4px",
    color: "#111827",
    fontSize: "13px",
    fontWeight: 800,
    letterSpacing: "0.02em",
  },
  link: {
    color: "#6b7280",
    fontSize: "14px",
    fontWeight: 500,
    textDecoration: "none",
    lineHeight: 1.4,
  },
  bottom: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: "12px 24px",
    borderTop: "1px solid #e5e7eb",
    padding: "18px 0 28px",
    color: "#6b7280",
    fontSize: "13px",
  },
};

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <nav style={styles.column} aria-label={title}>
      <h3 style={styles.columnTitle}>{title}</h3>

      {links.map((link) => (
        <Link key={link.href} href={link.href} style={styles.link}>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer style={styles.footer}>
      <div style={styles.shell}>
        <div style={styles.main}>
          <div style={styles.brandBlock}>
            <Link href="/" style={styles.logo}>
              SkillBridge
            </Link>

            <p style={styles.description}>
              Managed tutoring and project support for academic, creative, and
              technical work.
            </p>
          </div>

          <div style={styles.columns}>
            <FooterColumn title="Services" links={serviceLinks} />
            <FooterColumn title="Company" links={companyLinks} />
            <FooterColumn title="Legal" links={legalLinks} />
          </div>
        </div>

        <div style={styles.bottom}>
          <span>© 2026 SkillBridge. All rights reserved.</span>
          <span>Built for managed tutoring and project operations.</span>
        </div>
      </div>
    </footer>
  );
}