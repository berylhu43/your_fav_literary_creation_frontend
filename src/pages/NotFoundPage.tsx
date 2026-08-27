import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="py-8">
      <p className="eyebrow mb-3">404</p>
      <h1 className="text-4xl">This page isn't in the ledger.</h1>
      <p className="mt-4 text-muted">
        The link may be old or mistyped.{" "}
        <Link to="/" className="text-accent underline-offset-4 hover:underline">
          Back to the start
        </Link>
        .
      </p>
    </div>
  );
}
