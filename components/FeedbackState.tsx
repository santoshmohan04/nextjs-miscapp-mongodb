import { ReactNode } from "react";
import { Alert, Button, Spinner } from "react-bootstrap";

export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div className="feedbackState" role="status" aria-live="polite">
      <Spinner animation="border" size="sm" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  id = "empty-state-title",
  title,
  description,
  action,
}: {
  id?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <section className="feedbackState feedbackStateEmpty" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {description && <p>{description}</p>}
      {action}
    </section>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Alert variant="danger" role="alert" className="feedbackError">
      <span>{message}</span>
      {onRetry && (
        <Button type="button" variant="outline-danger" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </Alert>
  );
}
