export const AGE_BUCKETS = ["0-1", "1-3", "3-6", "6-plus"];

export const AGE_BUCKET_OPTIONS = [
  { value: "0-1", label: "0 – 1 year" },
  { value: "1-3", label: "1 – 3 years" },
  { value: "3-6", label: "3 – 6 years" },
  { value: "6-plus", label: "6+ years" },
];

export function normalizeAgeBuckets(value) {
  const raw = Array.isArray(value) ? value : [];
  return AGE_BUCKETS.filter((bucket) => raw.includes(bucket));
}

export function hasAllAgeBuckets(value) {
  const normalized = normalizeAgeBuckets(value);
  return AGE_BUCKETS.every((bucket) => normalized.includes(bucket));
}
