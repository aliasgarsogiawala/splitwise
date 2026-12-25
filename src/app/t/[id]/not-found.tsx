import Link from "next/link";

export default function TripNotFound() {
  return (
    <main className="page-center">
      <h1 className="title">This trip doesn&apos;t exist</h1>
      <p className="muted">
        Part of the link may be missing. Ask for it again, or start a new trip.
      </p>
      <Link href="/" className="link">
        Start a trip
      </Link>
    </main>
  );
}
