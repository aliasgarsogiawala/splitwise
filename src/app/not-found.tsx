import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page-center">
      <h1 className="title">Page not found</h1>
      <Link href="/" className="link">
        Go to the home page
      </Link>
    </main>
  );
}
