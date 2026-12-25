import { NewTrip } from "@/components/new-trip";
import { SavedTrips } from "@/components/saved-trips";
import { site } from "@/lib/site";

export default function Home() {
  return (
    <main className="min-h-dvh md:grid md:grid-cols-2">
      <header className="flex flex-col justify-end bg-brand px-5 pt-[calc(env(safe-area-inset-top)+4rem)] pb-7 text-brand-foreground md:p-12">
        <h1 className="figure text-7xl md:text-9xl">{site.name}</h1>
        <p className="mt-3 max-w-sm text-lg leading-snug">
          Write down who paid for what. Kitty works out who owes whom.
        </p>
      </header>
      <div className="mx-auto w-full max-w-md px-5 pt-8 pb-[calc(env(safe-area-inset-bottom)+2rem)] md:self-center md:py-12">
        <SavedTrips />
        <NewTrip />
      </div>
    </main>
  );
}
