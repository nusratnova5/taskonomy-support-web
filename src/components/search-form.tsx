import Form from "next/form";

export function SearchForm({ query = "" }: { query?: string }) {
  return (
    <Form action="/search" role="search" className="flex gap-2">
      <input
        type="search"
        name="q"
        defaultValue={query}
        key={query}
        maxLength={200}
        aria-label="Search guides and answers"
        placeholder="Search guides and answers"
        className="min-w-0 flex-1 rounded-md border border-input bg-card px-4 py-3"
      />
      <button type="submit" className="rounded-md bg-brand px-5 font-medium text-brand-foreground">
        Search
      </button>
    </Form>
  );
}
