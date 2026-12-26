'use client';

import { useEffect } from 'react';
import Link from 'next/link';

// Shown when a page could not load its data, e.g. while the API is down.
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-6 py-24 text-center">
      <h1 className="text-2xl font-extrabold">This page couldn&apos;t load</h1>
      <p className="text-base-content/70">
        We couldn&apos;t get the information from HomeBridge. Try again in a
        moment.
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="btn btn-primary rounded-lg"
        >
          Try again
        </button>
        <Link href="/" className="btn btn-ghost rounded-lg">
          Go to the home page
        </Link>
      </div>
    </div>
  );
}
