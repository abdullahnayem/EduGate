"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: "4rem 1.5rem", color: "#0b1b44" }}>
        <h1 style={{ fontSize: "2rem" }}>Something went wrong</h1>
        <p>The site could not be displayed. Please try again.</p>
        <button
          type="button"
          onClick={reset}
          style={{ background: "#10285f", color: "#fff", border: 0, borderRadius: 999, padding: "0.75rem 1.5rem", fontWeight: 600, cursor: "pointer" }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
