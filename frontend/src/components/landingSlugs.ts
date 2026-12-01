// Slug type for the landing pages. The list lives in ../routes.mjs, apart from the page copy
// in landingPages.ts (~25 KB), so App.tsx routes on it without dragging the copy into the entry bundle.
import { LANDING_SLUGS } from '../routes.mjs'

export { LANDING_SLUGS }
export type LandingSlug = typeof LANDING_SLUGS[number]
