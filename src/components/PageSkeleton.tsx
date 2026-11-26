export default function PageSkeleton({ label, variant = 'list' }: { label: string; variant?: 'list' | 'table' | 'lesson' }) {
  return (
    <div className={`page skeleton skeleton-${variant}`} role="status" aria-label={label}>
      <div aria-hidden className="skeleton-heading"><span /><span /></div>
      <div aria-hidden className="skeleton-body">
        {[0, 1, 2, 3, 4].map(line => <span key={line} />)}
      </div>
    </div>
  );
}
