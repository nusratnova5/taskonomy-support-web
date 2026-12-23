"use client";

import { ArrowRight, Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { recordSearch } from "@/app/search/actions";
import type { Hit } from "@/db/search";
import { enterTarget, isCurrent, moveActive } from "@/lib/search/box";
import { ResultRow } from "./result-row";
import { Shortcut } from "./shortcut";

type Answer = { query: string; hits: Hit[]; state: "ok" | "limited" | "failed" };

type Props = {
  query?: string;
  autoFocus?: boolean;
  /** A result was opened, or Esc was pressed with nothing left to close. */
  onDone?: () => void;
  /** Shows the keyboard shortcut inside the box. */
  hint?: boolean;
};

/** Safari and Firefox on a Mac do not focus a clicked link, so the list would close before the click landed. */
const keepFocus = (event: MouseEvent) => event.preventDefault();

export function SearchBox({ query = "", autoFocus, onDone, hint }: Props) {
  const [value, setValue] = useState(query);
  const [answer, setAnswer] = useState<Answer>();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const router = useRouter();
  const path = usePathname();
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const highlight = useRef<HTMLDivElement>(null);
  const recorded = useRef("");
  const answered = useRef("");

  const typed = value.trim().slice(0, 200);
  const shown = open && typed.length >= 2;
  const current = answer && isCurrent(answer.query, value) ? answer : undefined;
  // The last answer stays until the next one is here, so the list does not shut and open again on every key.
  const latest = shown ? answer : undefined;
  const hits = latest?.hits ?? [];
  const nothing = current?.state === "ok" && current.hits.length === 0;

  useEffect(() => {
    if (!open || typed.length < 2) return;
    const request = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(typed)}`, { signal: request.signal });
        if (request.signal.aborted) return;
        if (response.status === 429) return setAnswer({ query: typed, hits: [], state: "limited" });
        if (!response.ok) throw new Error();
        const body: { hits: Hit[] } = await response.json();
        // A late answer for older text must not replace a newer one.
        if (request.signal.aborted) return;
        // Other results: a row chosen in the old list means nothing in this one.
        if (answered.current !== typed) setActive(-1);
        answered.current = typed;
        setAnswer({ query: typed, hits: body.hits, state: "ok" });
      } catch {
        if (!request.signal.aborted) setAnswer({ query: typed, hits: [], state: "failed" });
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [open, typed]);

  // The highlight slides to the chosen row.
  useEffect(() => {
    const bar = highlight.current;
    if (!bar) return;
    const row = list.current?.children[active] as HTMLElement | undefined;
    bar.style.opacity = row ? "1" : "0";
    if (!row) return;
    bar.style.transform = `translateY(${row.offsetTop}px)`;
    bar.style.height = `${row.offsetHeight}px`;
    row.scrollIntoView({ block: "nearest" });
  }, [active, answer, shown]);

  function record() {
    if (recorded.current === typed) return;
    recorded.current = typed;
    void recordSearch(typed);
  }

  function close() {
    if (shown && nothing) record();
    setOpen(false);
    setActive(-1);
  }

  function opened(href: string) {
    record();
    setOpen(false);
    onDone?.();
    // The router does not announce a new "#" on the same page, so set it the browser's way.
    const [page, hash] = href.split("#");
    if (hash && page === path) window.location.hash = hash;
  }

  function keys(event: KeyboardEvent<HTMLInputElement>) {
    const composing = event.nativeEvent.isComposing || event.keyCode === 229;
    // While an input method is composing, these keys belong to it, not to the results.
    if (composing) {
      if (event.key === "Enter") event.preventDefault();
      return;
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && hits.length) {
      event.preventDefault();
      setActive(moveActive(active, event.key, hits.length));
    } else if (event.key === "ArrowDown") {
      setOpen(true);
    } else if (event.key === "Escape" && shown) {
      // Closes the list only, keeping the text (and the panel around it).
      event.preventDefault();
      close();
    } else if (event.key === "Escape" && onDone) {
      // Otherwise the browser would only empty the box and keep the panel open.
      event.preventDefault();
      onDone();
    } else if (event.key === "Enter") {
      const target = enterTarget({ query: value, active, hits, composing });
      if (!target) return;
      // Without a chosen row the form goes to the full search page by itself.
      if (!hits[active]) return setOpen(false);
      event.preventDefault();
      opened(target);
      if (!target.includes("#") || target.split("#")[0] !== path) router.push(target);
    }
  }

  const empty = latest?.state === "ok" && hits.length === 0;
  const note = !latest
    ? "Searching…"
    : latest.state === "limited"
      ? "Too many searches. Wait a minute."
      : latest.state === "failed"
        ? "Search is not working."
        : empty
          ? "Nothing found. Try fewer words."
          : "";

  return (
    <div className="relative text-left" onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && close()}>
      <Form action="/search" role="search" onSubmit={() => setOpen(false)}>
        <div className="flex items-center gap-2 rounded-panel border border-border bg-surface py-1.5 pr-1.5 pl-4 transition duration-[160ms] hover:border-input focus-within:border-brand/60 focus-within:ring-4 focus-within:ring-tint focus-within:shadow-float">
          <Search aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          <input
            type="search"
            name="q"
            value={value}
            maxLength={200}
            autoFocus={autoFocus}
            autoComplete="off"
            placeholder="Search guides and answers…"
            aria-label="Search guides and answers"
            role="combobox"
            aria-expanded={hits.length > 0}
            aria-controls={`${id}-list`}
            aria-activedescendant={hits[active] ? `${id}-${active}` : undefined}
            aria-autocomplete="list"
            onChange={(event) => {
              setValue(event.target.value);
              setActive(-1);
              setOpen(true);
              // Too short to search: the next list starts fresh.
              if (event.target.value.trim().length < 2) setAnswer(undefined);
            }}
            onKeyDown={keys}
            className="min-w-0 flex-1 bg-transparent py-2 outline-none"
          />
          {hint && !value && <Shortcut className="hidden border border-border px-1.5 py-0.5 sm:inline" />}
          <button type="submit" className="rounded-field bg-brand px-3 py-2 font-medium text-brand-foreground transition duration-[120ms] hover:brightness-110 sm:px-4">
            <ArrowRight aria-hidden className="size-5 sm:hidden" />
            <span className="sr-only sm:not-sr-only">Search</span>
          </button>
        </div>
      </Form>
      {shown && (
        <div className="search-results absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-panel border border-border bg-surface shadow-float">
          <div className="relative max-h-[min(26rem,60vh)] overflow-y-auto overscroll-contain">
            <div ref={highlight} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 bg-tint opacity-0 transition-[transform,height,opacity] duration-[160ms]" />
            <ul ref={list} id={`${id}-list`} role="listbox" aria-label="Results" className="relative">
              {hits.map((hit, index) => (
                <li key={hit.href} id={`${id}-${index}`} role="option" aria-selected={index === active}>
                  <Link
                    href={hit.href}
                    tabIndex={-1}
                    onMouseDown={keepFocus}
                    onMouseEnter={() => setActive(index)}
                    // A click that opens a new tab leaves this page as it is.
                    onClick={(event) => (event.metaKey || event.ctrlKey || event.shiftKey ? record() : opened(hit.href))}
                    className="block px-4 py-3"
                  >
                    <ResultRow hit={hit} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          {note && (
            <div className="px-4 py-4 text-muted-foreground">
              <p>{note}</p>
              {empty && <Link href="/tickets/new" onMouseDown={keepFocus} onClick={() => { record(); onDone?.(); }} className="mt-1 inline-block text-brand underline">Open a ticket</Link>}
              {latest?.state === "failed" && <Link href={`/search?q=${encodeURIComponent(typed)}`} onMouseDown={keepFocus} onClick={onDone} className="mt-1 inline-block text-brand underline">Use the full search page</Link>}
            </div>
          )}
        </div>
      )}
      <p role="status" className="sr-only">
        {!shown ? "" : !current ? "Searching…" : note || `${hits.length} ${hits.length === 1 ? "result" : "results"}`}
      </p>
    </div>
  );
}
