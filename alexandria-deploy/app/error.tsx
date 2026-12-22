"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <div style={{ padding: "60px 0" }} role="alert"><h1>Something went wrong</h1><p className="meta">Please try again. If it keeps happening, the problem is on our side.</p><button onClick={reset}>Try again</button></div>;
}
