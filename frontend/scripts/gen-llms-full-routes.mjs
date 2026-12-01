// Kernseiten in dist/llms-full.txt (gen-llms-full.mjs), geteilt mit dem Gate in check-dist-seo.mjs.
import { LANDING_ROUTES } from '../src/routes.mjs'

export const LLMS_FULL_ROUTES = [
  '/', '/squad/', '/access/',
  ...LANDING_ROUTES.map(r => `${r}/`),
  '/methodology/', '/team/', '/faq/',
]
