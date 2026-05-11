import Link from "next/link";

const services = [
  {
    title: "Tutoring",
    description:
      "Personalized support in Adobe software, coding, AI, data science, full-stack development, and school subjects.",
    href: "/request-tutoring",
    cta: "Request tutoring",
  },
  {
    title: "Project support",
    description:
      "Managed freelance help for design, websites, dashboards, automation, data analysis, video editing, and technical execution.",
    href: "/request-project",
    cta: "Request a project",
  },
];

const expertiseGroups = [
  {
    title: "Creative tools",
    items: ["Photoshop", "Illustrator", "Premiere Pro", "After Effects"],
  },
  {
    title: "Technical skills",
    items: ["Python", "AI basics", "Full-stack", "Data science"],
  },
  {
    title: "Academic support",
    items: ["Math", "Science", "Homework help", "Exam preparation"],
  },
];

const workflow = [
  {
    title: "Submit your request",
    description:
      "Tell us what you need, your level, timeline, and any important details.",
  },
  {
    title: "Internal review",
    description:
      "We review the scope and check availability inside the team.",
  },
  {
    title: "Expert assignment",
    description:
      "The most suitable tutor or freelancer is assigned to your request.",
  },
];

export default function HomePage() {
  return (
    <main>
      <section className="hero-section">
        <div className="site-shell hero-grid">
          <div className="hero-copy">
            <p className="section-kicker">Managed expert support</p>

            <h1>
              Professional tutoring and project help, matched by the right team.
            </h1>

            <p className="hero-lead">
              SkillBridge is a managed platform for tutoring and freelance
              services. Clients submit a request, and your team assigns the best
              available expert based on fit, scope, and availability.
            </p>

            <div className="hero-actions">
              <Link href="/request-tutoring" className="button button-primary">
                Request tutoring
              </Link>

              <Link href="/request-project" className="button button-secondary">
                Request a project
              </Link>
            </div>
          </div>

          <aside className="hero-panel" aria-label="Platform summary">
            <div className="hero-panel-row">
              <span className="panel-label">Model</span>
              <strong>Managed matching</strong>
            </div>

            <div className="hero-panel-divider" />

            <div className="hero-panel-list">
              <div>
                <span>01</span>
                <p>Clients submit tutoring or project requests.</p>
              </div>

              <div>
                <span>02</span>
                <p>Requests are reviewed internally before assignment.</p>
              </div>

              <div>
                <span>03</span>
                <p>The right expert from the team is selected.</p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="home-section">
        <div className="site-shell">
          <div className="section-heading">
            <p className="section-kicker">Services</p>
            <h2>Two clear ways to use SkillBridge</h2>
          </div>

          <div className="service-grid">
            {services.map((service) => (
              <article key={service.title} className="service-card">
                <div className="service-card-top">
                  <h3>{service.title}</h3>
                  <Link href={service.href}>{service.cta}</Link>
                </div>

                <p>{service.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section section-soft">
        <div className="site-shell expertise-layout">
          <div className="section-heading section-heading-tight">
            <p className="section-kicker">Expertise</p>
            <h2>Focused on practical, high-demand skills</h2>
            <p>
              A curated service offering for students, professionals, and
              clients who need reliable support.
            </p>
          </div>

          <div className="expertise-grid">
            {expertiseGroups.map((group) => (
              <div key={group.title} className="expertise-card">
                <h3>{group.title}</h3>

                <ul>
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="site-shell workflow-layout">
          <div className="section-heading section-heading-tight">
            <p className="section-kicker">Process</p>
            <h2>Simple for clients, controlled by your team</h2>
            <p>
              The experience stays clean on the front end while assignment and
              coordination remain internal.
            </p>
          </div>

          <div className="workflow-list">
            {workflow.map((step, index) => (
              <div key={step.title} className="workflow-item">
                <span>{String(index + 1).padStart(2, "0")}</span>

                <div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="site-shell cta-panel">
          <div>
            <p className="section-kicker">Get started</p>
            <h2>Submit a request and let the team handle the rest</h2>
          </div>

          <div className="cta-actions">
            <Link href="/request-tutoring" className="button button-primary">
              Request tutoring
            </Link>

            <Link href="/request-project" className="button button-secondary">
              Request a project
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}