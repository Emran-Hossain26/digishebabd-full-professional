// Entry bundled by scripts/prerender.mjs: exposes the default catalogue to Node
// so the build can write real HTML for every public page.

export {
  DEFAULT_SETTINGS,
  SEED_CATEGORIES,
  SEED_FAQS,
  SEED_PAGES,
  SEED_POSTS,
  SEED_PRODUCTS,
} from "../src/data/seed";
export { SEED_SOFTWARE } from "../src/data/software-seed";
export { SEED_SERVICES } from "../src/data/services-seed";
