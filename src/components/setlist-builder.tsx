"use client";

import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  GripVertical,
  Music,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useLocale } from "@/components/locale-provider";
import { getSavedEditSecret, saveEditSecret } from "@/lib/edit-secrets";
import { pickText } from "@/lib/i18n";
import { matchesSearch } from "@/lib/search";
import type {
  EventSummary,
  SetlistDetail,
  SetlistItemType,
  SongCatalogItem,
  UnitSummary,
} from "@/lib/types";

interface DraftItem {
  draftId: string;
  itemType: SetlistItemType;
  songId: string | null;
  song?: {
    id: string;
    titleJp: string;
    titleRomaji: string | null;
    titleEn: string | null;
    durationSec: number | null;
    units: UnitSummary[];
  } | null;
  customTitle: string | null;
  overrideLabel: string;
  note: string;
}

function makeDraftId(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatDuration(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs > 0) return `${hrs}h ${remMins}m`;
  return `${mins}m`;
}

function SortableDraftRow({
  item,
  index,
  total,
  songOrderNumber,
  locale,
  t,
  onMove,
  onRemove,
  onChangeField,
}: {
  item: DraftItem;
  index: number;
  total: number;
  songOrderNumber: number | null;
  locale: "en" | "ja";
  t: ReturnType<typeof useLocale>["t"];
  onMove: (from: number, to: number) => void;
  onRemove: (draftId: string) => void;
  onChangeField: (
    draftId: string,
    field: "overrideLabel" | "note",
    value: string,
  ) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.draftId });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  if (item.itemType !== "song") {
    const labelMap: Record<string, string> = {
      encore_break: t.encoreLabel,
      double_encore: t.doubleEncoreLabel,
      mc: t.mcLabel,
      medley: t.medleyLabel,
    };

    return (
      <div
        ref={setNodeRef}
        style={style}
        className={`flex flex-col gap-2 rounded-xl border border-dashed border-pink-500/40 bg-pink-500/5 px-3 py-2.5 ${
          isDragging ? "opacity-60 ring-2 ring-pink-400" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              {...attributes}
              {...listeners}
              className="cursor-grab text-zinc-500 hover:text-zinc-200 touch-none"
              aria-label="Drag item"
            >
              <GripVertical className="h-4 w-4" />
            </button>
            <span className="text-xs font-bold tracking-wider uppercase text-pink-300">
              {labelMap[item.itemType] ?? item.itemType}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMove(index, index - 1)}
              className="rounded p-1 text-zinc-400 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              aria-label="Move up"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={index === total - 1}
              onClick={() => onMove(index, index + 1)}
              className="rounded p-1 text-zinc-400 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              aria-label="Move down"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onRemove(item.draftId)}
              className="rounded p-1 text-zinc-400 hover:bg-red-500/20 hover:text-red-300 cursor-pointer"
              aria-label="Remove item"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        {(item.itemType === "mc" || item.itemType === "medley") && (
          <input
            type="text"
            value={item.note}
            onChange={(e) => onChangeField(item.draftId, "note", e.target.value)}
            placeholder={t.notePlaceholder}
            className="w-full rounded-lg border border-white/10 bg-zinc-950/70 px-2.5 py-1 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-pink-500 focus:outline-none"
          />
        )}
      </div>
    );
  }

  const primaryUnit = item.song?.units[0];
  const songTitle = item.song
    ? pickText(locale, item.song.titleJp, item.song.titleEn ?? item.song.titleRomaji)
    : item.customTitle ?? "Custom Track";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-xl border border-white/10 bg-zinc-950/80 p-3 space-y-2 ${
        isDragging ? "opacity-60 ring-2 ring-pink-400" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="mt-0.5 cursor-grab text-zinc-500 hover:text-zinc-200 touch-none shrink-0"
            aria-label="Drag song"
          >
            <GripVertical className="h-4 w-4" />
          </button>

          <span className="mt-0.5 inline-flex h-5 min-w-7 items-center justify-center rounded bg-white/10 px-1.5 text-[11px] font-bold text-pink-300 shrink-0">
            M{String(songOrderNumber ?? 0).padStart(2, "0")}
          </span>

          <div className="min-w-0 space-y-0.5">
            <div className="font-semibold text-sm text-white truncate">
              {songTitle}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
              {item.song?.units.map((u) => (
                <span
                  key={u.id}
                  className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-zinc-200"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: u.colorHex }}
                  />
                  {pickText(locale, u.nameJp, u.nameEn)}
                </span>
              ))}
              {!item.song && primaryUnit === undefined && (
                <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[11px] text-violet-300">
                  Custom
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(index, index - 1)}
            className="rounded p-1 text-zinc-400 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
            aria-label="Move up"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove(index, index + 1)}
            className="rounded p-1 text-zinc-400 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
            aria-label="Move down"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRemove(item.draftId)}
            className="rounded p-1 text-zinc-400 hover:bg-red-500/20 hover:text-red-300 cursor-pointer"
            aria-label="Remove song"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 pl-6">
        <input
          type="text"
          value={item.overrideLabel}
          onChange={(e) =>
            onChangeField(item.draftId, "overrideLabel", e.target.value)
          }
          placeholder={t.overridePlaceholder}
          className="rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-pink-500 focus:outline-none"
        />
        <input
          type="text"
          value={item.note}
          onChange={(e) => onChangeField(item.draftId, "note", e.target.value)}
          placeholder={t.notePlaceholder}
          className="rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-pink-500 focus:outline-none"
        />
      </div>
    </div>
  );
}

export function SetlistBuilder({
  event,
  initialDayNumber,
  initialSongsByDay,
  editingSetlist,
  forkFromSetlist,
}: {
  event: EventSummary;
  initialDayNumber: number;
  initialSongsByDay: Record<string, SongCatalogItem[]>;
  editingSetlist: SetlistDetail | null;
  forkFromSetlist: SetlistDetail | null;
}) {
  const router = useRouter();
  const { locale, t } = useLocale();

  const sourceSetlist = editingSetlist ?? forkFromSetlist;
  const startingDayNumber = sourceSetlist
    ? sourceSetlist.eventDay.dayNumber
    : initialDayNumber;

  const [selectedDayNumber, setSelectedDayNumber] =
    useState<number>(startingDayNumber);
  const [showCast, setShowCast] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUnitId, setSelectedUnitId] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [fullCastOnly, setFullCastOnly] = useState(false);

  // Custom unlisted song form
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customSongTitle, setCustomSongTitle] = useState("");
  const [customSongPerformer, setCustomSongPerformer] = useState("");

  // Draft metadata & items
  const [title, setTitle] = useState(
    editingSetlist
      ? editingSetlist.title
      : forkFromSetlist
        ? `${forkFromSetlist.title} (Remix)`
        : "",
  );
  const [authorName, setAuthorName] = useState(
    editingSetlist ? editingSetlist.authorName : "",
  );
  const [description, setDescription] = useState(
    editingSetlist?.description ?? forkFromSetlist?.description ?? "",
  );
  const [draftItems, setDraftItems] = useState<DraftItem[]>(() => {
    if (!sourceSetlist) return [];
    return sourceSetlist.items.map((item) => ({
      draftId: makeDraftId(),
      itemType: item.itemType,
      songId: item.songId,
      song: item.song
        ? {
            id: item.song.id,
            titleJp: item.song.titleJp,
            titleRomaji: item.song.titleRomaji,
            titleEn: item.song.titleEn,
            durationSec: item.song.durationSec,
            units: item.song.units,
          }
        : null,
      customTitle: item.customTitle,
      overrideLabel: item.overrideLabel ?? "",
      note: item.note ?? "",
    }));
  });

  const [editSecret, setEditSecret] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (editingSetlist) {
      setEditSecret(getSavedEditSecret(editingSetlist.slug));
    }
  }, [editingSetlist]);

  const activeDay =
    event.days.find((d) => d.dayNumber === selectedDayNumber) ?? event.days[0];

  const daySongs = useMemo(
    () => (activeDay ? (initialSongsByDay[activeDay.id] ?? []) : []),
    [activeDay, initialSongsByDay],
  );

  const filteredSongs = useMemo(() => {
    return daySongs.filter((song) => {
      if (selectedUnitId !== "all") {
        const matchesUnit = song.units.some(
          (u) => u.id === selectedUnitId || u.parentId === selectedUnitId,
        );
        if (!matchesUnit) return false;
      }
      if (selectedCategory !== "all" && song.category !== selectedCategory) {
        return false;
      }
      if (
        fullCastOnly &&
        song.castStatus !== "full_cast" &&
        song.castStatus !== "unit_only"
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const searchable = [
          song.titleJp,
          song.titleRomaji ?? "",
          song.titleEn ?? "",
          ...song.aliases,
          song.animeTitleJp ?? "",
          song.animeTitleEn ?? "",
          ...song.units.flatMap((u) => [u.nameJp, u.nameEn]),
        ]
          .join(" ")
          .normalize("NFKC")
          .toLowerCase();
        if (!matchesSearch(searchable, searchQuery)) return false;
      }
      return true;
    });
  }, [daySongs, selectedUnitId, selectedCategory, fullCastOnly, searchQuery]);

  const addedSongCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of draftItems) {
      if (item.songId) {
        map.set(item.songId, (map.get(item.songId) ?? 0) + 1);
      }
    }
    return map;
  }, [draftItems]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (eventDrag: DragEndEvent) => {
    const { active, over } = eventDrag;
    if (!over || active.id === over.id) return;
    setDraftItems((prev) => {
      const oldIdx = prev.findIndex((i) => i.draftId === active.id);
      const newIdx = prev.findIndex((i) => i.draftId === over.id);
      if (oldIdx === -1 || newIdx === -1) return prev;
      return arrayMove(prev, oldIdx, newIdx);
    });
  };

  const addCatalogSong = (song: SongCatalogItem) => {
    setDraftItems((prev) => [
      ...prev,
      {
        draftId: makeDraftId(),
        itemType: "song",
        songId: song.id,
        song: {
          id: song.id,
          titleJp: song.titleJp,
          titleRomaji: song.titleRomaji,
          titleEn: song.titleEn,
          durationSec: song.durationSec,
          units: song.units,
        },
        customTitle: null,
        overrideLabel: "",
        note: "",
      },
    ]);
  };

  const addCustomSong = () => {
    if (!customSongTitle.trim()) return;
    setDraftItems((prev) => [
      ...prev,
      {
        draftId: makeDraftId(),
        itemType: "song",
        songId: null,
        song: null,
        customTitle: customSongTitle.trim(),
        overrideLabel: customSongPerformer.trim(),
        note: "",
      },
    ]);
    setCustomSongTitle("");
    setCustomSongPerformer("");
    setShowCustomForm(false);
  };

  const addMarker = (itemType: SetlistItemType) => {
    setDraftItems((prev) => [
      ...prev,
      {
        draftId: makeDraftId(),
        itemType,
        songId: null,
        song: null,
        customTitle: null,
        overrideLabel: "",
        note: "",
      },
    ]);
  };

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= draftItems.length) return;
    setDraftItems((prev) => arrayMove(prev, from, to));
  };

  const removeItem = (draftId: string) => {
    setDraftItems((prev) => prev.filter((i) => i.draftId !== draftId));
  };

  const updateItemField = (
    draftId: string,
    field: "overrideLabel" | "note",
    value: string,
  ) => {
    setDraftItems((prev) =>
      prev.map((item) =>
        item.draftId === draftId ? { ...item, [field]: value } : item,
      ),
    );
  };

  const handleSave = async () => {
    if (!activeDay) return;
    if (draftItems.length === 0) {
      setErrorMsg(
        locale === "ja"
          ? "少なくとも1曲またはセクションを追加してください。"
          : "Add at least one song or section before saving.",
      );
      return;
    }

    setSaving(true);
    setErrorMsg(null);

    const payloadItems = draftItems.map((item) => ({
      itemType: item.itemType,
      songId: item.songId,
      customTitle: item.customTitle,
      overrideLabel: item.overrideLabel.trim() || null,
      note: item.note.trim() || null,
    }));

    const resolvedTitle =
      title.trim() ||
      `${pickText(locale, activeDay.labelJp, activeDay.labelEn)} Fantasy Setlist`;

    try {
      if (editingSetlist && editSecret) {
        const res = await fetch(`/api/setlists/${editingSetlist.slug}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            editSecret,
            title: resolvedTitle,
            authorName: authorName.trim() || "Anonymous Fan",
            description: description.trim() || null,
            items: payloadItems,
          }),
        });
        const data = (await res.json()) as {
          setlist?: SetlistDetail;
          error?: string;
        };
        if (!res.ok || !data.setlist) {
          throw new Error(data.error ?? "Failed to update setlist");
        }
        router.push(`/s/${data.setlist.slug}`);
      } else {
        const res = await fetch("/api/setlists", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventDayId: activeDay.id,
            title: resolvedTitle,
            authorName: authorName.trim() || "Anonymous Fan",
            description: description.trim() || null,
            items: payloadItems,
          }),
        });
        const data = (await res.json()) as {
          setlist?: SetlistDetail;
          editSecret?: string;
          error?: string;
        };
        if (!res.ok || !data.setlist) {
          throw new Error(data.error ?? "Failed to save setlist");
        }
        if (data.editSecret) {
          saveEditSecret(data.setlist.slug, data.editSecret);
        }
        router.push(`/s/${data.setlist.slug}`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed");
      setSaving(false);
    }
  };

  const songCount = draftItems.filter((i) => i.itemType === "song").length;
  const totalSec = draftItems.reduce(
    (sum, item) => sum + (item.song?.durationSec ?? (item.itemType === "song" ? 250 : 0)),
    0,
  );

  // Precompute M01, M02... numbering for songs
  let runningSongIndex = 0;
  const songNumbers = draftItems.map((item) => {
    if (item.itemType === "song") {
      runningSongIndex += 1;
      return runningSongIndex;
    }
    return null;
  });

  if (!activeDay) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Top Concert & Day Switcher */}
      <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-pink-400">
              {t.builderTitle}
            </div>
            <h1 className="text-lg sm:text-2xl font-bold text-white">
              {pickText(locale, event.titleJp, event.titleEn)}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              {pickText(locale, event.venueJp, event.venueEn)} ·{" "}
              {activeDay.eventDate}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {event.days.map((day) => {
              const active = day.dayNumber === activeDay.dayNumber;
              return (
                <button
                  key={day.id}
                  type="button"
                  disabled={Boolean(editingSetlist)}
                  onClick={() => setSelectedDayNumber(day.dayNumber)}
                  className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                    active
                      ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white shadow-md shadow-pink-500/20"
                      : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                  }`}
                >
                  {pickText(locale, day.labelJp, day.labelEn)}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowCast((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/10 cursor-pointer"
            >
              <Users className="h-3.5 w-3.5 text-pink-400" />
              <span>{showCast ? t.hideCast : t.showCast}</span>
              {showCast ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Day Cast Inspector */}
        {showCast && (
          <div className="grid gap-3 pt-2 border-t border-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {activeDay.lineup.map((unit) => (
              <div
                key={unit.id}
                className="rounded-xl border border-white/10 bg-zinc-950/70 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: unit.colorHex }}
                    />
                    <span className="text-xs font-bold text-white">
                      {pickText(locale, unit.nameJp, unit.nameEn)}
                    </span>
                  </div>
                  <span className="text-[11px] text-pink-300">
                    {pickText(locale, unit.noteJp, unit.noteEn)}
                  </span>
                </div>
                {unit.members.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {unit.members.map((m) => (
                      <span
                        key={m.id}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[11px] text-zinc-300"
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: m.colorHex }}
                        />
                        <span>
                          {pickText(locale, m.characterJp, m.characterEn)} (
                          {pickText(locale, m.castJp, m.castEn)})
                        </span>
                        {m.appearanceRole === "support" && (
                          <span className="rounded bg-amber-500/20 px-1 text-[10px] text-amber-300">
                            {t.supportTag}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Song Picker */}
        <section className="lg:col-span-6 rounded-2xl border border-white/10 bg-zinc-900/70 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Music className="h-4 w-4 text-pink-400" />
              <span>{t.songPickerTitle}</span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-zinc-300">
                {filteredSongs.length}
              </span>
            </h2>
            <button
              type="button"
              onClick={() => setShowCustomForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-pink-300 hover:bg-white/10 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.addCustomTitle}</span>
            </button>
          </div>

          {showCustomForm && (
            <div className="rounded-xl border border-pink-500/30 bg-pink-500/5 p-3 space-y-2.5">
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={customSongTitle}
                  onChange={(e) => setCustomSongTitle(e.target.value)}
                  placeholder={t.customSongPlaceholder}
                  className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-pink-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={customSongPerformer}
                  onChange={(e) => setCustomSongPerformer(e.target.value)}
                  placeholder={t.customArtistPlaceholder}
                  className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-pink-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={addCustomSong}
                className="inline-flex items-center gap-1.5 rounded-lg bg-pink-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-pink-400 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.addCustomBtn}</span>
              </button>
            </div>
          )}

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl border border-white/10 bg-zinc-950 pl-9 pr-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-pink-500 focus:outline-none"
            />
          </div>

          {/* Group Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedUnitId("all")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                selectedUnitId === "all"
                  ? "bg-white text-zinc-950"
                  : "bg-white/5 text-zinc-300 hover:bg-white/10"
              }`}
            >
              {t.allUnits}
            </button>
            {activeDay.lineup.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setSelectedUnitId(u.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  selectedUnitId === u.id
                    ? "bg-white text-zinc-950"
                    : "bg-white/5 text-zinc-300 hover:bg-white/10"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: u.colorHex }}
                />
                <span>{pickText(locale, u.nameJp, u.nameEn)}</span>
              </button>
            ))}
          </div>

          {/* Category + Full Cast Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 focus:border-pink-500 focus:outline-none"
            >
              <option value="all">{t.allCategories}</option>
              {Object.entries(t.catLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={fullCastOnly}
                onChange={(e) => setFullCastOnly(e.target.checked)}
                className="rounded border-white/20 bg-zinc-950 text-pink-500 focus:ring-pink-500"
              />
              <span>{t.fullCastOnly}</span>
            </label>
          </div>

          {/* Song List */}
          <div className="max-h-[600px] overflow-y-auto space-y-2 pr-1">
            {filteredSongs.map((song) => {
              const count = addedSongCounts.get(song.id) ?? 0;
              const mainTitle = pickText(
                locale,
                song.titleJp,
                song.titleRomaji ?? song.titleEn,
              );
              const secondaryTitle =
                locale === "ja"
                  ? song.titleRomaji !== song.titleJp
                    ? song.titleRomaji
                    : null
                  : song.titleJp !== mainTitle
                    ? song.titleJp
                    : null;

              return (
                <div
                  key={song.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-zinc-950/75 p-3 hover:border-white/20 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-sm text-white truncate">
                        {mainTitle}
                      </span>
                      {secondaryTitle && (
                        <span className="text-xs text-zinc-400 truncate">
                          ({secondaryTitle})
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {song.units.map((u) => (
                        <span
                          key={u.id}
                          className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-zinc-200"
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: u.colorHex }}
                          />
                          {pickText(locale, u.nameJp, u.nameEn)}
                        </span>
                      ))}

                      <span className="rounded bg-white/5 px-1.5 py-0.5 text-zinc-400">
                        {t.catLabels[song.category] ?? song.category}
                      </span>

                      {song.castStatus === "full_cast" && (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300 font-medium">
                          {t.fullCastBadge} ({song.presentMemberCount}/
                          {song.totalMemberCount})
                        </span>
                      )}

                      {song.castStatus === "partial_cast" && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300 font-medium">
                          {t.partialCastBadge} ({song.presentMemberCount}/
                          {song.totalMemberCount})
                        </span>
                      )}

                      {song.playedInRelatedEvent && (
                        <span className="inline-flex items-center gap-1 rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-300 font-medium">
                          <Sparkles className="h-2.5 w-2.5" />
                          {t.playedAtPriorBadge}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => addCatalogSong(song)}
                    className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      count > 0
                        ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                        : "bg-white/10 text-white hover:bg-pink-500"
                    }`}
                  >
                    {count > 0 ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>
                          {t.inSetlist} ({count})
                        </span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        <span>{t.addSong}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Fantasy Setlist Draft */}
        <section className="lg:col-span-6 rounded-2xl border border-white/10 bg-zinc-900/70 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white">
              {t.yourSetlist}
            </h2>
            <div className="flex items-center gap-3 text-xs text-zinc-400">
              <span>
                <strong className="text-white">{songCount}</strong> {t.tracks}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {t.estimatedTime}:{" "}
                <strong className="text-white">
                  {formatDuration(totalSec)}
                </strong>
              </span>
            </div>
          </div>

          {/* Metadata Inputs */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="text-zinc-400 font-medium">
                {t.setlistTitleLabel}
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.setlistTitlePlaceholder}
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-pink-500 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-zinc-400 font-medium">{t.authorLabel}</span>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder={t.authorPlaceholder}
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-pink-500 focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="text-zinc-400 font-medium">
              {t.descriptionLabel}
            </span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.descriptionPlaceholder}
              className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-pink-500 focus:outline-none"
            />
          </label>

          {/* Structure Markers */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => addMarker("encore_break")}
              className="rounded-lg border border-pink-500/30 bg-pink-500/10 px-2.5 py-1 text-xs font-medium text-pink-300 hover:bg-pink-500/20 cursor-pointer"
            >
              {t.insertEncore}
            </button>
            <button
              type="button"
              onClick={() => addMarker("double_encore")}
              className="rounded-lg border border-pink-500/30 bg-pink-500/10 px-2.5 py-1 text-xs font-medium text-pink-300 hover:bg-pink-500/20 cursor-pointer"
            >
              {t.insertDoubleEncore}
            </button>
            <button
              type="button"
              onClick={() => addMarker("mc")}
              className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-white/10 cursor-pointer"
            >
              {t.insertMc}
            </button>
            <button
              type="button"
              onClick={() => addMarker("medley")}
              className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-white/10 cursor-pointer"
            >
              {t.insertMedley}
            </button>
          </div>

          {/* Sortable Items */}
          {draftItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-zinc-950/50 p-8 text-center text-sm text-zinc-400">
              {t.emptySetlist}
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={draftItems.map((i) => i.draftId)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                  {draftItems.map((item, idx) => (
                    <SortableDraftRow
                      key={item.draftId}
                      item={item}
                      index={idx}
                      total={draftItems.length}
                      songOrderNumber={songNumbers[idx] ?? null}
                      locale={locale}
                      t={t}
                      onMove={moveItem}
                      onRemove={removeItem}
                      onChangeField={updateItemField}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-pink-500/20 hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>
              {saving
                ? t.saving
                : editingSetlist && editSecret
                  ? t.updateSetlist
                  : t.saveAndShare}
            </span>
          </button>
        </section>
      </div>
    </div>
  );
}
