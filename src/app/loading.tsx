export default function Loading() {
  return (
    <main className="page">
      <div className="skl skl-bar" style={{ height: 90 }} />
      <div className="skl skl-bar" style={{ height: 40, width: '70%' }} />
      <div className="skl skl-bar" style={{ height: 42 }} />
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="skl skl-row" />
      ))}
    </main>
  );
}
