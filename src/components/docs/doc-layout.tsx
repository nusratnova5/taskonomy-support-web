import type { ReactNode } from "react";
import { DocsBar } from "./docs-bar";
import { Toc } from "./toc";

type Item = { text: string; id: string };

/**
 * The frame of every docs page: the title, the bar for small screens, the text, and on wide screens the list of sections beside both
 * rows. The second row takes any height it has to spare, so the list can stay in view the whole way down. The text stays within 48rem, like
 * every page of text, so a line never grows past what is easy to read. Where there is no list of sections beside it, the whole frame is that width and centred, so the title, the bar and the text line up.
 */
export function DocLayout({ header, contents = [], ratedArticle, children }: { header: ReactNode; contents?: Item[]; ratedArticle?: number; children: ReactNode }) {
  return (
    <article className="docs mx-auto grid w-full max-w-[45rem] min-w-0 items-start xl:mx-0 xl:max-w-none xl:grid-cols-[minmax(0,1fr)_15.5rem] xl:grid-rows-[auto_1fr] xl:gap-x-12">
      <div className="min-w-0 xl:col-start-1">{header}</div>
      <DocsBar items={contents} />
      {contents.length > 0 && (
        <div className="hidden xl:sticky xl:top-22 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:block">
          <Toc items={contents} ratedArticle={ratedArticle} />
        </div>
      )}
      <div className="max-w-[45rem] min-w-0 xl:col-start-1">{children}</div>
    </article>
  );
}
