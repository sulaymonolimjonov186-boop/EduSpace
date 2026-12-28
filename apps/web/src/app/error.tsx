"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <section>
        <h1>500 · EduSpace</h1>
        <button onClick={reset}>Qayta urinish · Повторить · Retry</button>
      </section>
    </main>
  );
}
