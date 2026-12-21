import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { anchorer } from "@/lib/content/headings";

type Node = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Node[] };

const textOf = (node: Node): string => node.value ?? node.children?.map(textOf).join("") ?? "";

/** Gives each top-level h2 the address the contents list links to. */
function headingIds() {
  return (tree: Node) => {
    const id = anchorer();
    for (const node of tree.children ?? []) {
      if (node.tagName === "h2") node.properties = { ...node.properties, id: id(textOf(node).trim()) };
    }
  };
}

/** Raw HTML is not rendered, and unsafe link addresses are removed. */
export function Markdown({ source }: { source: string }) {
  return (
    <div className="prose-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[headingIds]}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
