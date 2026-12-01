const GMAIL_PATTERN = /^[a-z0-9](?:[a-z0-9]|\.(?!\.)){4,28}[a-z0-9]@gmail\.com$/i;

export function emailProblem(value: string): string | undefined {
  const v = value.trim();
  if (!v) return "Enter an email address.";
  if (!/@gmail\.com$/i.test(v)) return "Use a Gmail address (name@gmail.com).";
  if (!GMAIL_PATTERN.test(v)) return "That isn't a valid Gmail address (6–30 letters, numbers or periods).";
  return undefined;
}

export function canonicalEmail(value: string): string {
  const v = value.trim().toLowerCase();
  const [local, domain] = v.split("@");
  if (domain !== "gmail.com") return v;
  return `${local.split("+")[0].replace(/\./g, "")}@${domain}`;
}