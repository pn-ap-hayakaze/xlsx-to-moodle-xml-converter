export function buildCategoryPath(category: string, subcategory?: string): string {
  const parts = [category, subcategory]
    .flatMap((value) => splitCategoryPath(value))
    .filter((value) => value.length > 0);

  return parts.join("/");
}

function splitCategoryPath(value: string | undefined): string[] {
  if (!value) {
    return [];
  }

  return value
    .split("/")
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0);
}
