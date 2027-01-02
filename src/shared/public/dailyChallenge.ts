import { z } from 'zod'
export { resolveStage, type StageDefinition } from '../stages/stageCatalog'
export { regionalText } from '../localization/gameText'
const id = z.string().min(1).max(256)
export const standardEntry = z.strictObject({
  date: z.iso.date(),
  stageId: id,
  modifierIds: z.array(id).optional(),
  squad: z
    .array(id)
    .min(1)
    .max(12)
    .refine((ids) => new Set(ids).size === ids.length),
})
export const openingEntry = z.strictObject({
  date: z.iso.date(),
  themeId: id,
  squadId: id,
  voucherSetId: id,
  operators: z.array(id).length(3),
})
