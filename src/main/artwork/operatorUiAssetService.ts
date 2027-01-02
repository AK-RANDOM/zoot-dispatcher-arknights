import { app } from 'electron'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { OperatorClass } from '../../shared/operators/operator'
import {
  CLASS_ICON_FILES,
  factionIconFile,
  subclassIconFile,
} from '../../shared/operators/operatorAssets'
import { getOperatorDataset } from '../data/operatorDataService'

const cache = new Map<string, Promise<string | null>>()

function bundledRoot(): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'bundled-data', 'operators')
    : join(app.getAppPath(), 'resources', 'bundled-data', 'operators')
}

function readPng(path: string): Promise<string | null> {
  const existing = cache.get(path)
  if (existing) return existing
  const request = readFile(path)
    .then((data) => 'data:image/png;base64,' + data.toString('base64'))
    .catch(() => {
      cache.delete(path)
      return null
    })
  cache.set(path, request)
  return request
}

export async function getBundledClassIcon(operatorClass: OperatorClass): Promise<string | null> {
  const filename = CLASS_ICON_FILES[operatorClass]
  if (!filename) return null
  return readPng(join(bundledRoot(), 'class-icons', filename))
}

export async function getSubclassIcon(subclassId: string): Promise<string | null> {
  const filename = subclassIconFile(subclassId)
  if (!filename) return null
  return readPng(join(bundledRoot(), 'subclass-icons', filename))
}

export async function getFactionIcon(factionId: string): Promise<string | null> {
  const dataset = await getOperatorDataset()
  const filename = factionIconFile(dataset.factionLabels[factionId])
  if (!filename) return null
  return readPng(join(bundledRoot(), 'faction-icons', filename))
}
