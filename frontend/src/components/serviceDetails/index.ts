// Pop-up texts behind the six capability tiles of every service page (Simeon 05.12.2026): the tile
// shows icon and title, the pop-up explains in the register of a news agency, lead first. The pop-up
// must never scroll, so the three paragraphs stay under DETAIL_MAX together. Facts come from the
// same page's copy; one [lead, background, context] entry per tile, in tile order.
import type { LandingSlug } from '../landingSlugs'
import { PART as SOC } from './managedSoc'
import { PART as APPS } from './apps'
import { PART as CODE } from './code'
import { PART as TESTING } from './testing'
import { PART as EXPANSION } from './expansion'
import { PART as VANTA } from './vanta'
import { PART as NIS2 } from './nis2'

export type TileText = [lead: string, background: string, context?: string]
export type DetailPart = Partial<Record<LandingSlug, { en: TileText[]; de: TileText[] }>>

export const DETAIL_MAX = 1000

export const DETAILS: DetailPart = { ...SOC, ...APPS, ...CODE, ...TESTING, ...EXPANSION, ...VANTA, ...NIS2 }
