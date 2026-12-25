import { ArrowLeft, FileQuestion } from 'lucide-react';
import { Link } from 'react-router';

/**
 * Fallback page displayed when no route matches the current URL.
 */
export function NotFoundPage() {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="flex min-h-[60vh] flex-col items-center justify-center text-center"
    >
      <FileQuestion className="h-12 w-12 text-stone-400" aria-hidden="true" />
      <h1 id="not-found-heading" className="mt-4 text-2xl font-semibold text-stone-900">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-stone-600">
        The page you requested does not exist in this dashboard shell.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-500 focus:ring-offset-2"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Overview
      </Link>
    </section>
  );
}
