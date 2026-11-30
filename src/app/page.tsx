import { HomeClient } from "@/components/home-client";
import { getFeaturedEvents, getPublicSetlists } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const events = getFeaturedEvents();
  const recentSetlists = getPublicSetlists();

  return <HomeClient events={events} recentSetlists={recentSetlists} />;
}
