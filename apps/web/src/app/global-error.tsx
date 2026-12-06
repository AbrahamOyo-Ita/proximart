"use client";

/** Last-resort boundary: the root layout itself failed, so no providers exist. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="en-NG">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#F7F8F6" }}>
        <main
          style={{
            minHeight: "100dvh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            padding: 24,
            textAlign: "center",
            color: "#101A14",
          }}
        >
          <h1 style={{ fontSize: 24, margin: 0 }}>Proximart could not start</h1>
          <p style={{ maxWidth: 420, color: "#5E6862", lineHeight: 1.5 }}>
            This is not something you did. Reload the app; if it persists, quote the reference
            below.
          </p>
          <code style={{ fontSize: 12, color: "#5E6862" }}>{error.digest ?? "no-reference"}</code>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- the root layout may have failed; a full document load is the only safe escape. */}
          <a
            href="/"
            style={{
              marginTop: 8,
              background: "#0E4937",
              color: "#fff",
              padding: "12px 20px",
              borderRadius: 12,
              textDecoration: "none",
              fontWeight: 500,
            }}
          >
            Reload Proximart
          </a>
        </main>
      </body>
    </html>
  );
}
