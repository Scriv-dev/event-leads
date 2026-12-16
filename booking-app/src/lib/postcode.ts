// UK postcode handling. Validates the format and splits out the outward code (e.g. "S66" from "S66 8AB").

const POSTCODE_RE = /^([A-Z]{1,2}[0-9][A-Z0-9]?) ?([0-9][A-Z]{2})$/;
const OUTWARD_RE = /^[A-Z]{1,2}[0-9][A-Z0-9]?$/;

export type ParsedPostcode = { full: string; outward: string; inward: string | null };

/** Accepts a full postcode ("s66 8ab", "S668AB") or just the outward code ("S66"). */
export function parsePostcode(input: string): ParsedPostcode | null {
  const cleaned = input.toUpperCase().replace(/\s+/g, " ").trim();
  const compact = cleaned.replace(/ /g, "");
  const m = compact.match(POSTCODE_RE);
  if (m) return { full: `${m[1]} ${m[2]}`, outward: m[1], inward: m[2] };
  if (OUTWARD_RE.test(compact)) return { full: compact, outward: compact, inward: null };
  return null;
}

export function isFullPostcode(p: ParsedPostcode): boolean {
  return p.inward !== null;
}
