const services = [
  ['Web', 'Next.js 16.4.6 / React 19.3.0'],
  ['API', 'NestJS with Fastify'],
  ['OCR worker', 'FastAPI with a provider interface'],
  ['Infrastructure', 'PostgreSQL and private MinIO'],
];

export default function HomePage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
        Phase 1 scaffold
      </p>
      <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
        Home Solar Management
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-8 opacity-75">
        Mobile-first survey research with mock bill extraction, explicit review,
        and role-based access planned for the first vertical slice.
      </p>

      <section
        className="mt-12 grid gap-4 sm:grid-cols-2"
        aria-label="Services"
      >
        {services.map(([name, detail]) => (
          <article
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
            key={name}
          >
            <h2 className="font-semibold">{name}</h2>
            <p className="mt-2 text-sm opacity-70">{detail}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
