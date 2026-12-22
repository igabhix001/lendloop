import { ImageResponse } from "next/og";

export const alt = "LendLoop — Borrow what you need. Lend what you don't.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function loadGoogleFont(family: string, weight: number, italic = false) {
  try {
    const ital = italic ? `ital,wght@1,${weight}` : `wght@${weight}`;
    const cssUrl = `https://fonts.googleapis.com/css2?family=${family}:${ital}&display=swap`;
    const css = await fetch(cssUrl, {
      headers: {
        // Request TTF/OTF format supported directly by Satori inside ImageResponse
        "User-Agent": "Mozilla/5.0 (Linux; U; Android 2.2) AppleWebKit/533.1 (KHTML, like Gecko) Version/4.0 Mobile Safari/533.1",
      },
    }).then((r) => r.text());
    const match = css.match(/src:\s*url\(([^)]+)\)\s*format\(['"](?:truetype|opentype)['"]\)/);
    if (!match?.[1]) return null;
    const res = await fetch(match[1]);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

export default async function OpenGraphImage() {
  const [frauncesRegular, frauncesItalic, jakartaMedium, jakartaBold] = await Promise.all([
    loadGoogleFont("Fraunces", 500, false),
    loadGoogleFont("Fraunces", 500, true),
    loadGoogleFont("Plus+Jakarta+Sans", 500, false),
    loadGoogleFont("Plus+Jakarta+Sans", 700, false),
  ]);

  const fonts: Array<{
    name: string;
    data: ArrayBuffer;
    weight: 400 | 500 | 600 | 700;
    style: "normal" | "italic";
  }> = [];
  if (frauncesRegular) fonts.push({ name: "Fraunces", data: frauncesRegular, weight: 500, style: "normal" });
  if (frauncesItalic) fonts.push({ name: "Fraunces", data: frauncesItalic, weight: 500, style: "italic" });
  if (jakartaMedium) fonts.push({ name: "Plus Jakarta Sans", data: jakartaMedium, weight: 500, style: "normal" });
  if (jakartaBold) fonts.push({ name: "Plus Jakarta Sans", data: jakartaBold, weight: 700, style: "normal" });

  const displayFont = frauncesRegular ? "Fraunces, Georgia, serif" : "Georgia, serif";
  const sansFont = jakartaMedium ? "Plus Jakarta Sans, system-ui, sans-serif" : "system-ui, sans-serif";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          background: "#f8f6ef",
          color: "#1a241e",
          fontFamily: sansFont,
          border: "14px solid #173f35",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <svg width="212" height="64" viewBox="0 0 258 78">
            <rect y="11" width="246" height="66" fill="#173f35" />
            <rect x="13" y="2.5" width="243" height="61" fill="#ffffff" stroke="#1a241e" strokeWidth="4.5" />
            <g fill="#1a241e" transform="translate(134.5 33) scale(0.9) translate(-134.5 -33) translate(27 47)">
              <path transform="translate(0.000 0) scale(0.0194631 -0.0194631)" d="M135 0H1083V253H440V1490H135Z" />
              <path transform="translate(22.772 0) scale(0.0194631 -0.0194631)" d="M135 0H1134V253H440V628H1080V877H440V1237H1132V1490H135Z" />
              <path transform="translate(47.217 0) scale(0.0194631 -0.0194631)" d="M135 0H447V685C447 773 438 933 427 1113C519 927 574 818 657 684L1085 0H1426V1490H1114V775C1114 677 1122 517 1133 371C1068 526 1005 639 946 736L475 1490H135Z" />
              <path transform="translate(77.833 0) scale(0.0194631 -0.0194631)" d="M659 0C1112 0 1385 280 1385 746C1385 1210 1112 1490 664 1490H135V0ZM440 263V1227H646C931 1227 1081 1079 1081 746C1081 411 931 263 644 263Z" />
              <path transform="translate(106.852 0) scale(0.0194631 -0.0194631)" d="M135 0H1083V253H440V1490H135Z" />
              <path transform="translate(129.624 0) scale(0.0194631 -0.0194631)" d="M789 -20C1184 -20 1484 259 1484 744C1484 1231 1184 1510 789 1510C394 1510 94 1231 94 744C94 260 394 -20 789 -20ZM789 251C558 251 404 425 404 744C404 1064 558 1239 789 1239C1020 1239 1174 1065 1174 744C1174 425 1020 251 789 251Z" />
              <path transform="translate(160.570 0) scale(0.0194631 -0.0194631)" d="M789 -20C1184 -20 1484 259 1484 744C1484 1231 1184 1510 789 1510C394 1510 94 1231 94 744C94 260 394 -20 789 -20ZM789 251C558 251 404 425 404 744C404 1064 558 1239 789 1239C1020 1239 1174 1065 1174 744C1174 425 1020 251 789 251Z" />
              <path transform="translate(191.517 0) scale(0.0194631 -0.0194631)" d="M135 0H440V487H709C1052 487 1249 692 1249 987C1249 1280 1055 1490 716 1490H135ZM440 733V1238H659C846 1238 934 1137 934 987C934 837 846 733 660 733Z" />
            </g>
          </svg>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "22px", maxWidth: "900px" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "78px",
              fontWeight: 500,
              lineHeight: 1.04,
              letterSpacing: "-0.03em",
              fontFamily: displayFont,
              color: "#1a241e",
            }}
          >
            <span>Borrow what you need.</span>
            <span style={{ color: "#173f35", fontStyle: frauncesItalic ? "italic" : "normal" }}>
              Lend what you don&apos;t.
            </span>
          </div>
          <div style={{ display: "flex", fontSize: "25px", color: "#4a574f", lineHeight: 1.4 }}>
            Calm, privacy-first tool sharing for neighbors — live availability and automated reminders.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #d7ded4",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#4a574f",
          }}
        >
          <span>Neighborhood Tool-Lending Board</span>
          <span style={{ color: "#173f35", fontWeight: 700 }}>lendloop-opal.vercel.app</span>
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length > 0 ? fonts : undefined },
  );
}
