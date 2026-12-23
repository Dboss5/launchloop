import { ImageResponse } from "next/og";
import { site } from "@/lib/config";
import { getProduct, isLive } from "@/lib/queries";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Product name and tagline";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const found = await getProduct((await params).slug);
  const p = found && isLive(found) ? found : null;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#F8FAFC", color: "#1C1C21", borderLeft: "24px solid #FF6154" }}>
        <div style={{ fontSize: 32, color: "#DA552F" }}>{site.name}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 92, letterSpacing: -3 }}>{p?.name ?? site.name}</div>
          <div style={{ fontSize: 42, color: "#6F767D", lineHeight: 1.3 }}>{p?.tagline ?? site.tagline}</div>
        </div>
        <div style={{ fontSize: 30, color: "#4F46E5" }}>{p ? `${p.voteCount} upvotes` : " "}</div>
      </div>
    ),
    size,
  );
}
