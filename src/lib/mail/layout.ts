/** The shared look of every email: a branded card with one button. Table layout and inline styles, because mail apps ignore the rest. */
export type Layout = {
  /** The first line, in large type. */
  heading: string;
  /** Short paragraphs under it. Plain text: it is escaped here. */
  paragraphs?: string[];
  /** What someone wrote, shown under the paragraphs: who it is from, and the text. */
  quote?: { from: string; text: string; images?: { cid: string; name: string }[]; files?: string[] };
  /** Label and value rows, for example the ticket number. */
  details?: [string, string][];
  action?: { label: string; url: string };
  /** Small print under the card. */
  note?: string;
  /** The grey line shown beside the subject in some mail apps. */
  preview?: string;
};

const BRAND = "#1f6f4a";
const INK = "#111815";
const MUTED = "#6b7570";
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const quotePictures = ({ images = [], files = [] }: NonNullable<Layout["quote"]>) =>
  images.map((i) => `<img src="cid:${escape(i.cid)}" alt="${escape(i.name)}" style="display:block;max-width:100%;height:auto;margin:14px 0 0;border-radius:8px;border:1px solid #e3e8e5">`).join("") +
  (files.length ? `<p style="margin:14px 0 0;font-size:13px;line-height:20px;color:${MUTED}">Also attached: ${files.map(escape).join(", ")}. Open the ticket to download.</p>` : "");

/** Plain white, one column, one button: nothing but the message. */
export function renderHtml(l: Layout, siteUrl: string): string {
  const host = escape(siteUrl.replace(/^https?:\/\//, ""));
  const paragraphs = (l.paragraphs ?? []).map((p) => `<p style="margin:0 0 24px;font-size:16px;line-height:26px;color:${MUTED}">${escape(p)}</p>`).join("");
  const quote = l.quote
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;background:#f5f7f6;border-radius:12px"><tr><td style="padding:18px 20px"><p style="margin:0 0 10px;font-size:14px;font-weight:600;color:${BRAND}">${escape(l.quote.from)}</p><div style="font-size:15px;line-height:24px;color:${INK};white-space:pre-wrap">${escape(l.quote.text)}</div>${quotePictures(l.quote)}</td></tr></table>`
    : "";
  const details = l.details?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;border-top:1px solid #ebeeec">${l.details
        .map(([k, v]) => `<tr><td style="padding:12px 0;border-bottom:1px solid #ebeeec;font-size:14px;color:${MUTED};width:120px;vertical-align:top">${escape(k)}</td><td style="padding:12px 0;border-bottom:1px solid #ebeeec;font-size:14px;color:${INK};font-weight:500;vertical-align:top">${escape(v)}</td></tr>`)
        .join("")}</table>`
    : "";
  const action = l.action
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 32px"><tr><td style="border-radius:999px;background:${BRAND}"><a href="${escape(l.action.url)}" style="display:inline-block;padding:13px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px">${escape(l.action.label)}</a></td></tr></table>`
    : "";
  const note = l.note ? `<p style="margin:0 0 20px;font-size:13px;line-height:20px;color:${MUTED}">${escape(l.note)}</p>` : "";
  const nav = [["Guides", "/docs"], ["Contact us", "/contact"]]
    .map(([label, path]) => `<a href="${escape(siteUrl + path)}" style="color:${INK};font-weight:500;text-decoration:none">${label}</a>`)
    .join(`<span style="color:#c5ccc8">&nbsp;&nbsp;/&nbsp;&nbsp;</span>`);
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:${FONT}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escape(l.preview ?? l.heading)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff"><tr><td align="center" style="padding:40px 20px 48px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">
<tr><td style="padding:0 0 40px;font-size:15px;font-weight:700;letter-spacing:-0.2px;color:${INK}"><a href="${escape(siteUrl)}" style="color:${INK};text-decoration:none"><span style="color:${BRAND}">&#9679;</span>&nbsp; Taskonomy Support</a></td></tr>
<tr><td>
<h1 style="margin:0 0 16px;font-size:26px;line-height:34px;font-weight:700;letter-spacing:-0.5px;color:${INK}">${escape(l.heading)}</h1>${paragraphs}${quote}${details}${action}
</td></tr>
<tr><td style="padding:28px 0 0;border-top:1px solid #ebeeec">${note}<p style="margin:0 0 6px;font-size:13px;line-height:20px">${nav}</p><p style="margin:0;font-size:12px;line-height:18px;color:#98a29d">&copy; Taskonomy Support &nbsp;&middot;&nbsp; <a href="${escape(siteUrl)}" style="color:#98a29d;text-decoration:none">${host}</a></p></td></tr>
</table></td></tr></table></body></html>`;
}
