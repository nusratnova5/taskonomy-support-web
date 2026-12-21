"use client";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <section className="text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-muted-foreground">
        Please try again. If it keeps happening, email info@taskonomy.app.
      </p>
      <button type="button" onClick={() => retry()} className="mt-6 rounded-md border border-border px-4 py-2">
        Try again
      </button>
    </section>
  );
}
