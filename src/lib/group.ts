const GROUP_ID_RE = /^[a-f0-9]{16}$/;

export function isValidGroupId(value: string | null | undefined): value is string {
  return typeof value === "string" && GROUP_ID_RE.test(value);
}

export function newGroupId(): string {
  return crypto.randomUUID().replaceAll("-", "").slice(0, 16);
}
