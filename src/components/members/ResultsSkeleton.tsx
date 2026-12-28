// Shown inside the Suspense boundary while Results streams in — keeps the
// page chrome (tabs, search) stable so only the results area shimmers.
export function ResultsSkeleton() {
  return (
    <div>
      <div className="skl skl-bar" style={{ height: 18, width: '55%', margin: '8px 2px' }} />
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="skl skl-row" />
      ))}
    </div>
  );
}
