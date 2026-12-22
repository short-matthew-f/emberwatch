// Parse a pasted invite without ever navigating to its host.
export function inviteCode(value) {
  let raw = value.trim();
  try {
    const url = new URL(raw);
    raw = url.searchParams.get("party") ?? url.searchParams.get("room") ?? "";
  } catch {
    /* A plain code is expected most of the time. */
  }
  raw = raw.trim().toUpperCase();
  return /^(?:R?[A-Z2-9]{5})$/.test(raw) ? raw : "";
}
