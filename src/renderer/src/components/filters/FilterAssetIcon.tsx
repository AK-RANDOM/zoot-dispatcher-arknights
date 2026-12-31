import { useEffect, useState } from 'react'
import { subclassIconFile } from '../../../../shared/operators/operatorAssets'
import { bundledIconUrl } from '../artwork/bundledIcons'
import useImageRecovery from '../../hooks/useImageRecovery'

type AssetKind = 'subclass' | 'faction'

function FilterAssetIcon({
  kind,
  id,
  className = '',
}: {
  kind: AssetKind
  id: string
  className?: string
}): React.JSX.Element {
  const bundledUrl =
    kind === 'subclass'
      ? bundledIconUrl('subclass-icons', subclassIconFile(id))
      : bundledIconUrl('faction-icons', `logo_${id}.png`)
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null)
  const image = useImageRecovery(bundledUrl ?? fallbackUrl)

  useEffect(() => {
    let active = true
    if (bundledUrl) return
    setFallbackUrl(null)
    const request =
      kind === 'subclass' ? window.desktop.getSubclassIcon(id) : window.desktop.getFactionIcon(id)
    void request.then((next) => {
      if (active) setFallbackUrl(next)
    })
    return () => {
      active = false
    }
  }, [bundledUrl, id, kind])

  return image.src ? (
    <img className={className} {...image} alt="" aria-hidden="true" draggable={false} />
  ) : (
    <span className={`${className} filter-asset-icon--placeholder`} aria-hidden="true" />
  )
}

export function SubclassIcon(props: { id: string; className?: string }): React.JSX.Element {
  return <FilterAssetIcon kind="subclass" {...props} />
}

export function FactionIcon(props: { id: string; className?: string }): React.JSX.Element {
  return <FilterAssetIcon kind="faction" {...props} />
}
