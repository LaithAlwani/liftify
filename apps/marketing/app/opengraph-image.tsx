import { ImageResponse } from "next/og";

export const alt = "Liftify — Simple home workouts for beginners";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: "80px",
          background:
            "linear-gradient(135deg, #0f172a 0%, #111a2e 55%, #0b2a24 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            fontSize: 84,
            fontWeight: 800,
            letterSpacing: "-0.04em",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 96,
              height: 96,
              borderRadius: 24,
              background: "#10b981",
              color: "#04261c",
              fontSize: 64,
              fontWeight: 900,
            }}
          >
            L
          </div>
          Liftify
        </div>
        <div
          style={{
            marginTop: 36,
            fontSize: 48,
            fontWeight: 700,
            lineHeight: 1.15,
            maxWidth: 900,
            color: "#34d399",
          }}
        >
          Start working out at home, without feeling lost.
        </div>
        <div style={{ marginTop: 28, fontSize: 30, color: "#94a3b8" }}>
          Free and made for beginners · liftify.com
        </div>
      </div>
    ),
    { ...size },
  );
}
