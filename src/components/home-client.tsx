"use client";

import { Calendar, MapPin, Music, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { useLocale } from "@/components/locale-provider";
import { pickText } from "@/lib/i18n";
import type { EventSummary, PublicSetlistCard } from "@/lib/types";

export function HomeClient({
  events,
  recentSetlists,
}: {
  events: EventSummary[];
  recentSetlists: PublicSetlistCard[];
}) {
  const { locale, t } = useLocale();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 space-y-12">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-indigo-950/50 to-fuchsia-950/40 p-6 sm:p-10 shadow-2xl">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-pink-500/30 bg-pink-500/10 px-3 py-1 text-xs font-semibold text-pink-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.featuredBadge}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            {t.brand}
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            {t.tagline}
          </p>
        </div>
      </section>

      {/* Featured Events */}
      <section className="space-y-6">
        {events.map((event) => (
          <div
            key={event.id}
            className="rounded-3xl border border-white/10 bg-zinc-900/70 p-6 sm:p-8 shadow-xl space-y-6"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  {pickText(locale, event.titleJp, event.titleEn)}
                </h2>
                {(event.subtitleJp || event.subtitleEn) && (
                  <p className="text-sm text-zinc-400">
                    {pickText(locale, event.subtitleJp, event.subtitleEn)}
                  </p>
                )}
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-200 self-start">
                <MapPin className="h-3.5 w-3.5 text-pink-400" />
                <span>{pickText(locale, event.venueJp, event.venueEn)}</span>
              </div>
            </div>

            {/* Day Cards */}
            <div className="grid gap-5 md:grid-cols-2">
              {event.days.map((day) => (
                <div
                  key={day.id}
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-zinc-950/70 p-5 space-y-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-sm font-bold text-pink-300">
                        <Calendar className="h-4 w-4" />
                        <span>{pickText(locale, day.labelJp, day.labelEn)}</span>
                      </div>
                      <span className="text-xs text-zinc-400">
                        {day.eventDate} · 17:00 JST
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        <Users className="h-3.5 w-3.5" />
                        <span>{t.lineupHeading}</span>
                      </div>
                      <div className="space-y-1.5">
                        {day.lineup.map((unit) => (
                          <div
                            key={unit.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-1.5 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: unit.colorHex }}
                              />
                              <span className="font-semibold text-zinc-100 truncate">
                                {pickText(locale, unit.nameJp, unit.nameEn)}
                              </span>
                            </div>
                            <span className="text-zinc-400 text-right shrink-0">
                              {pickText(locale, unit.noteJp, unit.noteEn)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/events/${event.id}/build?day=${day.dayNumber}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-pink-500/20 hover:brightness-110 transition-all"
                  >
                    <Music className="h-4 w-4" />
                    <span>
                      {t.buildDayPrefix}{" "}
                      {pickText(locale, day.labelJp, day.labelEn)} {t.setlistWord}
                    </span>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Recent Community Fantasy Setlists */}
      {recentSetlists.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg sm:text-xl font-bold text-white">
            {t.recentSetlists}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentSetlists.map((s) => (
              <Link
                key={s.id}
                href={`/s/${s.slug}`}
                className="group rounded-2xl border border-white/10 bg-zinc-900/70 p-5 hover:border-pink-500/40 hover:bg-zinc-900 transition-all space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-pink-300 font-medium">
                  <span>{pickText(locale, s.dayLabelJp, s.dayLabelEn)}</span>
                  <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-zinc-300">
                    {s.songCount} {t.tracks}
                  </span>
                </div>
                <h3 className="font-bold text-white group-hover:text-pink-300 transition-colors line-clamp-2">
                  {s.title}
                </h3>
                {s.description && (
                  <p className="text-xs text-zinc-400 line-clamp-2">
                    {s.description}
                  </p>
                )}
                <div className="text-xs text-zinc-500">
                  {t.byAuthor} {s.authorName}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
