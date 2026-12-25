import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { TripView } from "@/components/trip-view";
import { getTrip } from "@/lib/trips";

const loadTrip = cache(async (id: string) => {
  await connection();
  return getTrip(id);
});

export async function generateMetadata({
  params,
}: PageProps<"/t/[id]">): Promise<Metadata> {
  const trip = await loadTrip((await params).id);
  if (!trip) return { title: "Trip not found" };
  return {
    title: trip.name,
    manifest: `/t/${trip.id}/app.webmanifest`,
    appleWebApp: { title: trip.name },
    // Anyone with the link can open a trip, so keep it out of search results.
    robots: { index: false, follow: false },
  };
}

export default async function TripPage({ params }: PageProps<"/t/[id]">) {
  const trip = await loadTrip((await params).id);
  if (!trip) notFound();
  return <TripView initial={trip} />;
}
