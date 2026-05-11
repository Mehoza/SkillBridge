import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";

const navLinks = [
  { href: "/tutoring", label: "Tutoring" },
  { href: "/projects", label: "Projects" },
  { href: "/request-tutoring", label: "Request tutoring" },
  { href: "/request-project", label: "Request project" },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-shell site-header-inner">
        <Link href="/" className="brand" aria-label="SkillBridge home">
          <span className="brand-symbol">
            <span />
          </span>

          <span className="brand-name">SkillBridge</span>
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className="main-nav-link">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <Show when="signed-out">
            <Link href="/sign-in" className="header-link">
              Sign in
            </Link>

            <Link href="/sign-up" className="header-button">
              Get started
            </Link>
          </Show>

          <Show when="signed-in">
            <Link href="/dashboard" className="header-link">
              Dashboard
            </Link>

            <UserButton />
          </Show>
        </div>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navLinks.map((link) => (
          <Link key={link.href} href={link.href} className="mobile-nav-link">
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}