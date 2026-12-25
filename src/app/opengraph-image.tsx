import { ImageResponse } from "next/og";

export const alt = "Taskonomy Support: guides, answers and help from the Taskonomy team";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The picture a shared link to any page of this site shows. The same for every page, so it is made once. */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0d1a13",
          color: "#f2f7f4",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: "#5fcf8f", display: "flex" }} />
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>Taskonomy</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>Taskonomy Support</div>
          <div style={{ fontSize: 36, color: "#9db8a8", lineHeight: 1.3 }}>Guides, answers and help from the Taskonomy team.</div>
        </div>
        <div style={{ fontSize: 28, color: "#5fcf8f" }}>Guides · FAQ · Community</div>
      </div>
    ),
    size,
  );
}
