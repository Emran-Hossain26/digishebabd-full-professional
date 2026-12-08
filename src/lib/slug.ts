// URL slug for a category name. The same rule is used by scripts/prerender.mjs.

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const serviceCategoryUrl = (groupEn: string) => `/services/category/${slugify(groupEn)}`;
export const softwareCategoryUrl = (categoryEn: string) => `/software/category/${slugify(categoryEn)}`;
export const shopCategoryUrl = (name: string) => `/shop/category/${slugify(name)}`;
