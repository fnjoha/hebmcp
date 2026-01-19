function toCamel(key: string): string {
  if (key.startsWith("__")) {
    return key;
  }
  return key.replace(/_([a-z])/g, (_, chr: string) => chr.toUpperCase());
}

export function camelizeKeysDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => camelizeKeysDeep(item)) as T;
  }
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      result[toCamel(key)] = camelizeKeysDeep(val);
    }
    return result as T;
  }
  return value;
}

export function filterProducts<T extends { __typename?: string }>(items: T[]): T[] {
  return items.filter((item) => item.__typename === "Product");
}
