import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { slugify } from "@/lib/content/slug";

/** Raw HTML is not rendered, and unsafe link addresses are removed. */
export function Markdown({ source }: { source: string }) {
  return (
    <div className="prose-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{ h2: ({ children }) => <h2 id={slugify(String(children))}>{children}</h2> }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
