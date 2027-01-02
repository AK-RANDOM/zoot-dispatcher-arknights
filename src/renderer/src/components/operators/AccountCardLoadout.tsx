import { useState, type CSSProperties } from 'react'
import type { ImportedAccountOperatorState } from '../../../../shared/account/arknightsAccountReconciliation'
import { skillIconSource } from './skillIconSource'
import catalogData from '../../assets/card-modules/catalog.json'

const catalog: Record<string, { operatorId: string; type: string; tint: number[] }> = catalogData
const moduleIcons = import.meta.glob<string>('../../assets/card-modules/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
})
const withModules = new Set(
  Object.values(catalog)
    .filter((entry) => entry.type !== 'original')
    .map((entry) => entry.operatorId),
)

function moduleStyle(rgb: number[]) {
  const [r, g, b] = rgb.map((v) => v / 255),
    high = Math.max(r, g, b),
    low = Math.min(r, g, b),
    delta = high - low,
    light = (high + low) / 2
  const saturation = delta ? (delta / (1 - Math.abs(2 * light - 1))) * 100 : 0
  if (saturation < 2) return undefined
  const hue = !delta
    ? 0
    : ((high === r ? (g - b) / delta : high === g ? (b - r) / delta + 2 : (r - g) / delta + 4) *
        60 +
        360) %
      360
  const dark = rgb.map((value) => value * 0.3 + 18 * 0.7)
  const darkHigh = Math.max(...dark) / 255,
    darkLow = Math.min(...dark) / 255
  const darkLight = (darkHigh + darkLow) / 2
  const darkSaturation =
    darkHigh === darkLow ? 0 : ((darkHigh - darkLow) / (1 - Math.abs(2 * darkLight - 1))) * 100
  return {
    '--module-hue': hue,
    '--module-saturation': `${Math.min(100, darkSaturation * 2.07)}%`,
    '--module-lightness': `${((Math.max(...dark) + Math.min(...dark)) / 510) * 100}%`,
    '--module-border-saturation': `${saturation}%`,
  } as CSSProperties
}

function SkillIcon({
  id,
  mastery,
  slot,
  icon,
  operatorId,
}: {
  operatorId?: string
  id: string
  mastery?: number
  slot?: number
  icon?: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const src = skillIconSource(id, failedUrl, icon, operatorId)
  if (!src) return slot ? <span className="locked-card-skill loadout-fallback">S{slot}</span> : null
  return (
    <div
      className="locked-card-skill"
      aria-label={`Selected skill${slot ? ' S' + slot : ''}${mastery === undefined ? '' : `, mastery ${mastery}`}`}
    >
      <img src={src} alt="Selected skill" onError={() => setFailedUrl(src)} />
      {mastery !== undefined && mastery > 0 && (
        <span className="locked-card-mastery" aria-label={`Mastery ${mastery}`}>
          <svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
            {[
              [6, 3],
              [3, 8],
              [9, 8],
            ]
              .slice(0, mastery)
              .map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="2" />
              ))}
          </svg>
        </span>
      )}
    </div>
  )
}

export default function AccountCardLoadout({
  progress,
  generated,
}: {
  generated?: import('../../features/dispatch/standard/standardLoadouts').RolledLoadout
  progress: ImportedAccountOperatorState | null | undefined
}) {
  const [failed, setFailed] = useState<string | null>(null)
  const skill =
    generated && 'selectedSkill' in generated ? generated.selectedSkill : progress?.selectedSkill
  const module = generated?.equippedModule ?? progress?.equippedModule
  const known = module ? catalog[module.id] : null
  const hasModules = progress && withModules.has(progress.operatorId)
  const type =
    generated?.equippedModule?.type ??
    (progress && known?.operatorId === progress.operatorId
      ? known.type === 'original' && !hasModules
        ? null
        : known.type
      : module === null && hasModules
        ? 'original'
        : null)
  const style = type && type !== 'original' && known ? moduleStyle(known.tint) : undefined
  const url = type ? moduleIcons[`../../assets/card-modules/${type}.png`] : null
  return (
    <>
      {skill && <SkillIcon key={skill.id} operatorId={progress?.operatorId} {...skill} />}
      {type && (
        <div
          className="locked-card-module"
          data-original={type === 'original'}
          data-gray={!style}
          style={style}
          aria-label={
            type === 'original'
              ? 'Original Module'
              : `${type?.toUpperCase()} module${module && 'level' in module && module.level ? `, level ${module.level}` : ''}`
          }
        >
          {url && failed !== url ? (
            <img src={url} alt={type.toUpperCase()} onError={() => setFailed(url)} />
          ) : (
            <span className="loadout-fallback">
              {type === 'original' ? 'Orig' : type.toUpperCase()}
            </span>
          )}
          {type !== 'original' && module && 'level' in module && module.level !== undefined && (
            <span className="locked-card-module-level">{module.level}</span>
          )}
        </div>
      )}
    </>
  )
}
