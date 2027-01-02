import { githubApiFetch } from './githubApiFetch.ts'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import * as fs from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import type { DataPackageInputSnapshot } from '../../src/shared/data-package/dataPackage.ts'

export const DATA_PIN_PATH = 'src/shared/dataPackagePin.ts'
export const ARTWORK_PIN_PATH = 'src/shared/artworkSources.ts'

/** Branches own their layout. Reject ambiguity rather than updating a stale duplicate. */
export async function branchFilePath(
  root: string,
  current: string,
  legacy: string,
): Promise<string> {
  const present: string[] = []
  for (const path of [current, legacy]) {
    try {
      if ((await fs.stat(join(root, path))).isFile()) present.push(path)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
  }
  if (present.length !== 1) throw new Error(`Expected one branch-owned file: ${current}, ${legacy}`)
  return present[0]
}

export async function dataSelectionPaths(root: string) {
  return {
    data: await branchFilePath(root, DATA_PIN_PATH, 'src/shared/data-package/dataPackagePin.ts'),
    artwork: await branchFilePath(root, ARTWORK_PIN_PATH, 'src/shared/artwork/artworkSources.ts'),
  }
}
const SELECTION_KEYS = ['packageId', 'artifactSha256', 'artifactBytes', 'snapshotSha256'] as const
export interface DataSelection {
  packageId: string
  artifactSha256: string
  artifactBytes: number
  snapshotSha256: string
}

export function readDataSelection(source: string): DataSelection {
  const values: Record<string, string | number> = {}
  for (const key of SELECTION_KEYS) {
    const pattern = new RegExp(
      `^(\\s*${key}: )(${key === 'artifactBytes' ? '\\d+' : "'[a-z0-9:]+'"})(,\\s*)$`,
      'gm',
    )
    const matches = [...source.matchAll(pattern)]
    if (matches.length !== 1) throw new Error(`Unexpected data pin field: ${key}`)
    values[key] = key === 'artifactBytes' ? Number(matches[0][2]) : matches[0][2].slice(1, -1)
  }
  const result = values as unknown as DataSelection
  if (
    !/^sha256:[a-f0-9]{64}$/.test(result.packageId) ||
    !/^[a-f0-9]{64}$/.test(result.artifactSha256) ||
    !/^[a-f0-9]{64}$/.test(result.snapshotSha256) ||
    !Number.isSafeInteger(result.artifactBytes) ||
    result.artifactBytes <= 0
  )
    throw new Error('Invalid data selection.')
  return result
}

/** Replace data values only; preserve the target branch's surrounding source and settings. */
export function replaceDataSelection(source: string, selection: DataSelection): string {
  readDataSelection(source)
  let updated = source
  for (const key of SELECTION_KEYS) {
    const value = key === 'artifactBytes' ? String(selection[key]) : `'${selection[key]}'`
    updated = updated.replace(
      new RegExp(`^(\\s*${key}: )([^\\r\\n]+?)(,\\s*)$`, 'gm'),
      (_match, before, _old, after) => `${before}${value}${after}`,
    )
  }
  const verified = readDataSelection(updated)
  if (SELECTION_KEYS.some((key) => verified[key] !== selection[key]))
    throw new Error('Data pin replacement failed.')
  return updated
}

export function git(root: string, args: string[], input?: string): string {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    input,
    windowsHide: true,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  }).trim()
}

export function assertCleanCheckout(root: string): void {
  if (git(root, ['status', '--porcelain', '--untracked-files=all']))
    throw new Error(`Daily refresh requires a clean isolated checkout: ${root}`)
}

export function assertChangedPaths(paths: string[], allowed: string[]): void {
  if (paths.some((path) => !allowed.includes(path)))
    throw new Error(`Changes outside the data allowlist: ${paths.join(', ')}`)
}

/** Stage explicit paths only, then check the complete tree against its original parent. */
export function commitDataChanges(
  root: string,
  parent: string,
  allowed: string[],
  message: string,
): string {
  if (git(root, ['rev-parse', 'HEAD']) !== parent) throw new Error('Checkout HEAD changed.')
  git(root, ['add', '--', ...allowed])
  const paths = git(root, ['diff', '--cached', '--name-only', '-z']).split('\0').filter(Boolean)
  assertChangedPaths(paths, allowed)
  const unstaged = git(root, ['diff', '--name-only', '-z']).split('\0').filter(Boolean)
  if (unstaged.length) throw new Error('Unexpected unstaged changes.')
  if (!paths.length) return parent
  git(root, [
    '-c',
    'user.name=github-actions[bot]',
    '-c',
    'user.email=41898282+github-actions[bot]@users.noreply.github.com',
    'commit',
    '-m',
    message,
  ])
  const commit = git(root, ['rev-parse', 'HEAD'])
  const parents = git(root, ['show', '-s', '--format=%P', commit])
  if (parents !== parent)
    throw new Error('Data commit must have exactly the target branch head as parent.')
  assertChangedPaths(
    git(root, ['diff', '--name-only', '-z', parent, commit]).split('\0').filter(Boolean),
    allowed,
  )
  return commit
}

/** All ref updates succeed together, or none do. Normal fast-forward rules protect concurrent work. */
export function pushDataCommits(
  mainRoot: string,
  updates: Array<{ root: string; commit: string; branch: string }>,
): void {
  for (const update of updates) {
    if (!['main', 'dev', 'codex/data-packages'].includes(update.branch))
      throw new Error('Unexpected target branch.')
    if (update.root !== mainRoot) git(mainRoot, ['fetch', '--no-tags', update.root, update.commit])
  }
  git(mainRoot, [
    'push',
    '--atomic',
    'origin',
    ...updates.map(({ commit, branch }) => `${commit}:refs/heads/${branch}`),
  ])
}

/** Check every mutable PRTS page, including the terminal page, even when GitHub heads match. */
export async function publishedDatesChanged(
  snapshot: DataPackageInputSnapshot,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const previous = snapshot.inputs.filter((input) =>
    input.url.startsWith('https://prts.wiki/api.php?'),
  )
  if (!previous.length) throw new Error('Previous snapshot has no PRTS inputs.')
  const template = new URL(previous[0].url)
  const current: Array<{ url: string; sha256: string; bytes: number }> = []
  for (let offset = 0; offset < 50_000; offset += 500) {
    const url = new URL(template)
    url.searchParams.set('offset', String(offset))
    const response = await fetchImpl(url.href, {
      signal: AbortSignal.timeout(120_000),
    })
    if (!response.ok) throw new Error(`PRTS check failed (${response.status}).`)
    const bytes = new Uint8Array(await response.arrayBuffer())
    const body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (
      !Array.isArray(body.cargoquery) ||
      body.cargoquery.length > 500 ||
      body.cargoquery.some(
        (row: { title?: { name?: unknown; releaseDate?: unknown } }) =>
          typeof row?.title?.name !== 'string' || typeof row?.title?.releaseDate !== 'string',
      )
    )
      throw new Error('Malformed PRTS response.')
    current.push({
      url: url.href,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      bytes: bytes.length,
    })
    if (body.cargoquery.length < 500) {
      if (offset === 0 && !body.cargoquery.length) throw new Error('PRTS date source is empty.')
      return (
        current.length !== previous.length ||
        current.some((input) => {
          const old = previous.find((entry) => entry.url === input.url)
          return !old || old.sha256 !== input.sha256 || old.bytes !== input.bytes
        })
      )
    }
  }
  throw new Error('PRTS pagination exceeded the daily-check bound.')
}

export async function writeDataSelection(root: string, selection: DataSelection): Promise<void> {
  const path = join(
    root,
    await branchFilePath(root, DATA_PIN_PATH, 'src/shared/data-package/dataPackagePin.ts'),
  )
  const source = await fs.readFile(path, 'utf8')
  const next = replaceDataSelection(source, selection)
  if (next !== source) await fs.writeFile(path, next)
}

export function readArtworkSelection(source: string): {
  repository: string
  revision: string
} {
  const repositories = [
    ...source.matchAll(/^\s*repository: '([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)',\s*$/gm),
  ]
  const revisions = [...source.matchAll(/^\s*revision: '([a-f0-9]{40})',\s*$/gm)]
  if (repositories.length !== 1 || revisions.length !== 1)
    throw new Error('Unexpected artwork source selection.')
  return { repository: repositories[0][1], revision: revisions[0][1] }
}

/** Only the immutable revision literal may change, never repository or URL-building code. */
export function replaceArtworkRevision(
  source: string,
  repository: string,
  revision: string,
): string {
  if (readArtworkSelection(source).repository !== repository || !/^[a-f0-9]{40}$/.test(revision))
    throw new Error('Invalid or different artwork repository/revision.')
  return source.replace(
    /^(\s*revision: ')[a-f0-9]{40}(',\s*)$/gm,
    (_match, before, after) => `${before}${revision}${after}`,
  )
}

async function artworkApi(
  repository: string,
  path: string,
  fetchImpl: typeof fetch,
): Promise<unknown> {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository))
    throw new Error('Invalid artwork repository.')
  const response = await githubApiFetch(process.env['GH_TOKEN'], fetchImpl)(
    `https://api.github.com/repos/${repository}/${path}`,
    {
      headers: { 'User-Agent': 'arknights-randomizer-daily-data' },
      signal: AbortSignal.timeout(120_000),
    },
  )
  if (!response.ok) throw new Error(`Artwork source check failed (${response.status}).`)
  return response.json()
}

export async function fetchArtworkRevision(
  repository: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const body = (await artworkApi(repository, 'git/ref/heads/main', fetchImpl)) as {
    object?: { sha?: string }
  }
  if (!body.object?.sha || !/^[a-f0-9]{40}$/.test(body.object.sha))
    throw new Error('Invalid artwork source revision.')
  return body.object.sha
}

/** Reject a rollback/history rewrite and a source without the two image directories. */
export async function validateArtworkAdvance(
  repository: string,
  previous: string[],
  revision: string,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  if (![revision, ...previous].every((sha) => /^[a-f0-9]{40}$/.test(sha)))
    throw new Error('Invalid artwork source revision.')
  const changed = [...new Set(previous)].filter((sha) => sha !== revision)
  if (!changed.length) return
  for (const old of changed) {
    const comparison = (await artworkApi(
      repository,
      `compare/${old}...${revision}`,
      fetchImpl,
    )) as { status?: string }
    if (comparison.status !== 'ahead')
      throw new Error('Artwork candidate must advance each branch without reverting or diverging.')
  }
  const entries = (await artworkApi(repository, `contents?ref=${revision}`, fetchImpl)) as Array<{
    name: string
    type: string
  }>
  if (
    !Array.isArray(entries) ||
    !['operators', 'integrated-strategies'].every((name) =>
      entries.some((entry) => entry.name === name && entry.type === 'dir'),
    ) ||
    !entries.some((entry) => entry.name === 'current.json' && entry.type === 'file')
  )
    throw new Error('Artwork candidate lacks mirror directories/manifest.')
}

/** Each scheduled attempt waits for its corresponding artwork start, even across UTC midnight. */
export function artworkSyncSince(schedule: string | undefined, now = new Date()): string {
  if (!schedule) return new Date(now.getTime() - 60 * 60_000).toISOString()
  const minute = schedule === '7 5 * * *' ? 0 : schedule === '27 5 * * *' ? 17 : null
  if (minute === null) throw new Error('Unknown metadata schedule. Check the artwork start time.')
  const start = new Date(now)
  start.setUTCHours(5, minute, 0, 0)
  if (start > now) start.setUTCDate(start.getUTCDate() - 1)
  return start.toISOString()
}

/** The mirror writes its own repository with its own token; this job only reads the result. */
export async function waitForArtworkMirror(options: {
  fetchImpl?: typeof fetch
  pause?: () => Promise<unknown>
  timeoutMs?: number
  since: string
}): Promise<void> {
  const deadline = Date.now() + (options.timeoutMs ?? 60 * 60_000)
  while (Date.now() < deadline) {
    const body = (await artworkApi(
      'AK-RANDOM/zoot-artwork',
      'actions/workflows/sync.yml/runs?branch=main&per_page=30',
      options.fetchImpl ?? fetch,
    )) as {
      workflow_runs?: Array<{
        head_branch: string
        run_started_at?: string
        created_at: string
        status: string
        conclusion: string | null
        html_url: string
      }>
    }
    // GitHub may retain stale queued entries. A retry has a new start but its original creation date.
    const runs = (body.workflow_runs ?? [])
      .filter((run) => run.head_branch === 'main')
      .map((run) => ({
        ...run,
        started: Date.parse(run.run_started_at ?? run.created_at),
      }))
      .filter((run) => run.started >= Date.parse(options.since))
      .sort((a, b) => b.started - a.started)
    const latest = runs[0]
    if (latest && !runs.some((run) => run.status !== 'completed')) {
      if (latest.conclusion !== 'success')
        throw new Error(
          `Artwork sync failed: ${latest.conclusion} (${latest.html_url}). Retry it before publishing.`,
        )
      console.log(`Confirmed successful artwork sync: ${latest.html_url}`)
      return
    }
    await (options.pause ?? (() => sleep(60_000)))()
  }
  throw new Error('Timed out waiting for the owned artwork sync; existing selections retained.')
}

export async function writeArtworkRevision(
  root: string,
  repository: string,
  revision: string,
): Promise<void> {
  const path = join(
    root,
    await branchFilePath(root, ARTWORK_PIN_PATH, 'src/shared/artwork/artworkSources.ts'),
  )
  const source = await fs.readFile(path, 'utf8')
  const next = replaceArtworkRevision(source, repository, revision)
  if (next !== source) await fs.writeFile(path, next)
}

/** Dispatch the existing CI workflow against a unique candidate ref and require its validate job. */
export async function validateCandidateOnGitHub(options: {
  repository: string
  token: string
  branch: string
  commit: string
  fetchImpl?: typeof fetch
  pause?: () => Promise<unknown>
  timeoutMs?: number
}): Promise<void> {
  if (options.repository !== 'AK-RANDOM/zoot-dispatcher-arknights' || !options.token)
    throw new Error('Repository-scoped GitHub credentials are required for CI validation.')
  const request = async (path: string, body?: object) => {
    const response = await (options.fetchImpl ?? fetch)(
      `https://api.github.com/repos/${options.repository}/${path}`,
      {
        method: body ? 'POST' : 'GET',
        headers: {
          Authorization: `Bearer ${options.token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'arknights-randomizer-daily-data',
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(30_000),
      },
    )
    if (!response.ok) throw new Error(`GitHub CI request failed (${response.status}).`)
    return response.status === 204 ? undefined : response.json()
  }
  await request('actions/workflows/ci.yml/dispatches', { ref: options.branch })
  const deadline = Date.now() + (options.timeoutMs ?? 70 * 60_000)
  while (Date.now() < deadline) {
    const result = await request(
      `actions/workflows/ci.yml/runs?event=workflow_dispatch&branch=${encodeURIComponent(options.branch)}&per_page=5`,
    )
    const run = result.workflow_runs?.find(
      (entry: { head_sha: string; head_branch: string }) =>
        entry.head_sha === options.commit && entry.head_branch === options.branch,
    )
    if (run?.status === 'completed') {
      if (run.conclusion !== 'success') throw new Error(`Candidate CI failed: ${run.conclusion}.`)
      const jobs = await request(`actions/runs/${run.id}/jobs`)
      if (
        !jobs.jobs?.some(
          (job: { name: string; conclusion: string }) =>
            job.name === 'validate' && job.conclusion === 'success',
        )
      )
        throw new Error('Candidate CI did not complete the required validate job.')
      // workflow_dispatch job checks are not eligible for required branch checks.
      // Attest the real, verified CI result as a commit status for this exact SHA.
      // This runs only after both the workflow and its validate job succeeded.
      await request(`statuses/${options.commit}`, {
        state: 'success',
        context: 'validate',
        target_url: `https://github.com/${options.repository}/actions/runs/${run.id}`,
        description: 'Existing CI validate job passed for this exact data candidate.',
      })
      return
    }
    await (options.pause ?? (() => sleep(15_000)))()
  }
  throw new Error('Timed out waiting for candidate CI validation.')
}
