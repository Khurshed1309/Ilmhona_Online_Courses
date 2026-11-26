export default function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="load-error">
      <p className="alert alert-danger" role="alert">{message}</p>
      <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>Повторить</button>
    </div>
  );
}
