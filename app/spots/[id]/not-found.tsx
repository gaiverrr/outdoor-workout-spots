import Link from "next/link";

export default function SpotNotFound() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-app p-4">
      <div className="text-center max-w-md">
        <div className="text-6xl mb-4" aria-hidden="true">🤔</div>
        <h1 className="text-3xl font-bold text-text-primary mb-3">
          Spot Not Found
        </h1>
        <p className="text-text-secondary mb-6">
          The workout spot you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <Link
          href="/"
          className="inline-block px-6 py-3 bg-accent rounded-xl font-semibold text-app hover:bg-accent-hover transition-colors duration-150"
        >
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
