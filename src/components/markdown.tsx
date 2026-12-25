import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ZoomImage } from "@/components/zoom-image";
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
        components={{
          // The node is left out, so it does not land on the page as an attribute.
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          table: ({ node: _node, ...props }) => (
            <div className="table-scroll">
              <table {...props} />
            </div>
          ),
          // Links to the Taskonomy app, or anywhere else off this site, open in a new tab so the guide stays open beside them.
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          a: ({ node: _node, href, children, ...props }) =>
            href?.startsWith("http") ? (
              <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
                {children}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              <a href={href} {...props}>{children}</a>
            ),
          // A paragraph that holds a picture becomes a plain block: the picture comes with a window that cannot sit inside a paragraph.
          p: ({ node, ...props }) => (node?.children.some((child) => "tagName" in child && child.tagName === "img") ? <div {...props} /> : <p {...props} />),
          // The node is left out, so it does not land on the page as an attribute. A picture can be opened larger.
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          img: ({ node: _node, ...props }) => <ZoomImage {...props} />,
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
