import { ImageResponse } from "next/og";
import { getSetlistBySlug } from "@/lib/queries";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const setlist = getSetlistBySlug(slug);

  if (!setlist) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#09090b",
            color: "#fafafa",
            fontSize: 40,
            fontWeight: 700,
          }}
        >
          Otaku Concert Setlist Builder
        </div>
      ),
      { width: 1200, height: 630 },
    );
  }

  const songItems = setlist.items.filter((i) => i.itemType === "song");
  const previewSongs = songItems.slice(0, 8);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "48px 56px",
          background:
            "linear-gradient(135deg, #09090b 0%, #1e1b4b 55%, #3b0764 100%)",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontSize: 20,
              color: "#f472b6",
              fontWeight: 700,
            }}
          >
            <span>{setlist.event.titleEn}</span>
            <span>•</span>
            <span>{setlist.eventDay.labelEn}</span>
          </div>
          <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1.15 }}>
            {setlist.title}
          </div>
          <div style={{ fontSize: 22, color: "#cbd5e1" }}>
            by {setlist.authorName} · {songItems.length} tracks
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            background: "rgba(9, 9, 11, 0.55)",
            border: "1px solid rgba(255,255,255,0.14)",
            borderRadius: 20,
            padding: "24px 28px",
          }}
        >
          {previewSongs.map((item, idx) => {
            const title =
              item.song?.titleJp ?? item.customTitle ?? "Custom Track";
            const unitLabel =
              item.overrideLabel ??
              item.song?.units.map((u) => u.nameEn).join(" / ") ??
              "";
            return (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 22,
                }}
              >
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                  <span style={{ color: "#f472b6", fontWeight: 700, width: 32 }}>
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span style={{ fontWeight: 600 }}>{title}</span>
                </div>
                <span style={{ fontSize: 18, color: "#cbd5e1" }}>
                  {unitLabel}
                </span>
              </div>
            );
          })}
          {songItems.length > 8 && (
            <div style={{ fontSize: 18, color: "#94a3b8", marginTop: 4 }}>
              + {songItems.length - 8} more songs...
            </div>
          )}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
