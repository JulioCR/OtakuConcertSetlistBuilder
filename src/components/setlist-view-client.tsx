"use client";

import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Copy,
  Edit3,
  GitFork,
  MapPin,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/locale-provider";
import { getSavedEditSecret } from "@/lib/edit-secrets";
import { pickText } from "@/lib/i18n";
import type { SetlistDetail } from "@/lib/types";

function formatDuration(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs > 0) return `${hrs}h ${remMins}m`;
  return `${mins}m`;
}

export function SetlistViewClient({ setlist }: { setlist: SetlistDetail }) {
  const { locale, t } = useLocale();
  const [copied, setCopied] = useState(false);
  const [canEdit, setCanEdit] = useState(false);

  useEffect(() => {
    setCanEdit(Boolean(getSavedEditSecret(setlist.slug)));
  }, [setlist.slug]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const songItems = setlist.items.filter((i) => i.itemType === "song");
  const totalSec = songItems.reduce(
    (sum, item) => sum + (item.song?.durationSec ?? 250),
    0,
  );

  let songIndex = 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{t.backToConcerts}</span>
      </Link>

      {/* Header Card */}
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-indigo-950/40 to-fuchsia-950/30 p-6 sm:p-8 space-y-5 shadow-2xl">
        <div className="flex flex-wrap items-center gap-2 text-xs text-pink-300 font-semibold">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{pickText(locale, setlist.event.titleJp, setlist.event.titleEn)}</span>
          <span>·</span>
          <span>
            {pickText(locale, setlist.eventDay.labelJp, setlist.eventDay.labelEn)}
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            {setlist.title}
          </h1>
          {setlist.description && (
            <p className="text-sm text-zinc-300 leading-relaxed">
              {setlist.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
          <span>
            {t.byAuthor} <strong className="text-zinc-200">{setlist.authorName}</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {setlist.eventDay.eventDate}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {pickText(locale, setlist.event.venueJp, setlist.event.venueEn)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {songItems.length} {t.tracks} · {formatDuration(totalSec)}
          </span>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-pink-500/20 hover:brightness-110 transition-all cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{t.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{t.copyLink}</span>
              </>
            )}
          </button>

          {canEdit && (
            <Link
              href={`/events/${setlist.event.id}/build?edit=${setlist.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>{t.editSetlist}</span>
            </Link>
          )}

          <Link
            href={`/events/${setlist.event.id}/build?fork=${setlist.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10 transition-colors"
          >
            <GitFork className="h-3.5 w-3.5" />
            <span>{t.forkSetlist}</span>
          </Link>
        </div>
      </div>

      {/* Program List */}
      <div className="rounded-3xl border border-white/10 bg-zinc-900/70 p-4 sm:p-6 space-y-2.5">
        {setlist.items.map((item) => {
          if (item.itemType !== "song") {
            const labelMap: Record<string, string> = {
              encore_break: t.encoreLabel,
              double_encore: t.doubleEncoreLabel,
              mc: t.mcLabel,
              medley: t.medleyLabel,
            };
            return (
              <div
                key={item.id}
                className="my-3 flex items-center gap-3 rounded-xl border border-dashed border-pink-500/40 bg-pink-500/5 px-4 py-2.5"
              >
                <span className="text-xs font-bold tracking-wider uppercase text-pink-300">
                  {item.overrideLabel ?? labelMap[item.itemType] ?? item.itemType}
                </span>
                {item.note && (
                  <span className="text-xs text-zinc-400">— {item.note}</span>
                )}
              </div>
            );
          }

          songIndex += 1;
          const units =
            item.overrideUnits.length > 0
              ? item.overrideUnits
              : item.song?.units ?? [];
          const primaryColor = units[0]?.colorHex ?? "#ec4899";

          const title = item.song
            ? pickText(
                locale,
                item.song.titleJp,
                item.song.titleRomaji ?? item.song.titleEn,
              )
            : item.customTitle ?? "Custom Track";

          const secondary =
            item.song &&
            locale === "en" &&
            item.song.titleJp !== title
              ? item.song.titleJp
              : item.song &&
                  locale === "ja" &&
                  item.song.titleRomaji &&
                  item.song.titleRomaji !== item.song.titleJp
                ? item.song.titleRomaji
                : null;

          return (
            <div
              key={item.id}
              className="flex items-start gap-3 rounded-2xl border border-white/10 bg-zinc-950/75 p-3.5 sm:p-4"
              style={{ borderLeftWidth: 4, borderLeftColor: primaryColor }}
            >
              <span className="mt-0.5 inline-flex h-6 min-w-9 items-center justify-center rounded-md bg-white/10 px-2 text-xs font-bold text-pink-300 shrink-0">
                M{String(songIndex).padStart(2, "0")}
              </span>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-bold text-sm sm:text-base text-white">
                    {title}
                  </span>
                  {secondary && (
                    <span className="text-xs text-zinc-400">{secondary}</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {item.overrideLabel ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-pink-500/15 px-2.5 py-0.5 text-pink-300 font-medium">
                      {item.overrideLabel}
                    </span>
                  ) : (
                    units.map((u) => (
                      <span
                        key={u.id}
                        className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-0.5 text-zinc-200"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: u.colorHex }}
                        />
                        {pickText(locale, u.nameJp, u.nameEn)}
                      </span>
                    ))
                  )}
                </div>

                {item.note && (
                  <p className="text-xs text-zinc-400 italic pt-0.5">
                    {item.note}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
