export type CastAvailabilityStatus =
  | "full_cast"
  | "partial_cast"
  | "unit_only"
  | "not_in_lineup";

export interface CastAvailabilityResult {
  status: CastAvailabilityStatus;
  presentCount: number;
  totalCount: number;
  missingMemberIds: string[];
}

/**
 * Computes whether a song's original members (or credited units) are present
 * on a specific concert day.
 */
export function getSongCastStatus(params: {
  songMemberIds: string[];
  dayMemberIds: ReadonlySet<string>;
  songUnitIds: string[];
  dayUnitIds: ReadonlySet<string>;
}): CastAvailabilityResult {
  const { songMemberIds, dayMemberIds, songUnitIds, dayUnitIds } = params;

  if (songMemberIds.length > 0) {
    const missingMemberIds = songMemberIds.filter((id) => !dayMemberIds.has(id));
    const presentCount = songMemberIds.length - missingMemberIds.length;

    if (presentCount === 0) {
      const hasUnit = songUnitIds.some((id) => dayUnitIds.has(id));
      return {
        status: hasUnit ? "partial_cast" : "not_in_lineup",
        presentCount: 0,
        totalCount: songMemberIds.length,
        missingMemberIds,
      };
    }

    return {
      status: missingMemberIds.length === 0 ? "full_cast" : "partial_cast",
      presentCount,
      totalCount: songMemberIds.length,
      missingMemberIds,
    };
  }

  const hasUnit = songUnitIds.some((id) => dayUnitIds.has(id));
  return {
    status: hasUnit ? "unit_only" : "not_in_lineup",
    presentCount: 0,
    totalCount: 0,
    missingMemberIds: [],
  };
}
