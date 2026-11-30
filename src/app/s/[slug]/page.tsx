import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SetlistViewClient } from "@/components/setlist-view-client";
import { getSetlistBySlug } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const setlist = getSetlistBySlug(slug);
  if (!setlist) {
    return { title: "Setlist Not Found" };
  }

  const songCount = setlist.items.filter((i) => i.itemType === "song").length;
  const description =
    setlist.description ??
    `${setlist.event.titleEn} (${setlist.eventDay.labelEn}) · ${songCount} tracks by ${setlist.authorName}`;

  return {
    title: `${setlist.title} | Otaku Setlist Builder`,
    description,
    openGraph: {
      title: setlist.title,
      description,
      images: [`/api/setlists/${slug}/og`],
    },
    twitter: {
      card: "summary_large_image",
      title: setlist.title,
      description,
      images: [`/api/setlists/${slug}/og`],
    },
  };
}

export default async function SharedSetlistPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const setlist = getSetlistBySlug(slug);
  if (!setlist) {
    notFound();
  }

  return <SetlistViewClient setlist={setlist} />;
}
