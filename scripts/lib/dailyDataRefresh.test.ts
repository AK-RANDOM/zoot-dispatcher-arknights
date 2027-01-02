import { afterEach, describe, expect, it } from 'vitest'
import * as fs from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import { createHash } from 'node:crypto'
import type { DataPackageInputSnapshot } from '../../src/shared/data-package/dataPackage'
import {
  artworkSyncSince,
  waitForArtworkMirror,
  assertCleanCheckout,
  commitDataChanges,
  DATA_PIN_PATH,
  git,
  publishedDatesChanged,
  pushDataCommits,
  readDataSelection,
  replaceDataSelection,
  writeDataSelection,
  validateCandidateOnGitHub,
  ARTWORK_PIN_PATH,
  readArtworkSelection,
  replaceArtworkRevision,
  fetchArtworkRevision,
  validateArtworkAdvance,
  writeArtworkRevision,
  dataSelectionPaths,
} from './dailyDataRefresh'

const oldSelection = {
  packageId: `sha256:${'a'.repeat(64)}`,
  artifactSha256: 'b'.repeat(64),
  artifactBytes: 1234,
  snapshotSha256: 'c'.repeat(64),
}
const nextSelection = {
  packageId: `sha256:${'d'.repeat(64)}`,
  artifactSha256: 'e'.repeat(64),
  artifactBytes: 2051491,
  snapshotSha256: 'f'.repeat(64),
}
const source = `// Branch-owned configuration\nexport const DATA_PACKAGE_PIN = {\n  packageId: '${oldSelection.packageId}',\n  artifactSha256: '${oldSelection.artifactSha256}',\n  artifactBytes: ${oldSelection.artifactBytes},\n  snapshotSha256: '${oldSelection.snapshotSha256}',\n  baseUrl: 'https://example.com/feed/',\n  updateChannel: 'preview' as const,\n}\n`
const artworkRepository = 'AK-RANDOM/zoot-artwork'
const artworkSource = [
  '// Branch-owned artwork code',
  'export const ARTWORK_SOURCE = {',
  `  repository: '${artworkRepository}',`,
  `  revision: '${'a'.repeat(40)}',`,
  '} as const',
  "export function artworkBaseUrl() { return 'branch-owned URL code' }",
  '',
].join('\n')
const roots: string[] = []
afterEach(async () => {
  const parent = resolve('.tmp/daily-refresh-tests') + sep
  for (const root of roots.splice(0)) {
    if (!resolve(root).startsWith(parent)) throw new Error('Unsafe test cleanup path.')
    await fs.rm(root, { recursive: true, force: true })
  }
})

async function repositories() {
  const parent = resolve('.tmp/daily-refresh-tests')
  await fs.mkdir(parent, { recursive: true })
  const root = await fs.mkdtemp(join(parent, 'test-'))
  roots.push(root)
  const origin = join(root, 'origin.git'),
    seed = join(root, 'seed')
  git(root, ['init', '--bare', '--initial-branch=main', origin])
  git(root, ['clone', origin, seed])
  git(seed, ['config', 'user.name', 'Test'])
  git(seed, ['config', 'user.email', 'test@example.com'])
  await fs.mkdir(dirname(join(seed, DATA_PIN_PATH)), { recursive: true })
  await fs.mkdir(dirname(join(seed, ARTWORK_PIN_PATH)), { recursive: true })
  await fs.writeFile(join(seed, DATA_PIN_PATH), source.replace("'preview'", "'production'"))
  await fs.writeFile(join(seed, ARTWORK_PIN_PATH), artworkSource)
  await fs.writeFile(join(seed, 'application.txt'), 'released main code\n')
  git(seed, ['add', '.'])
  git(seed, ['commit', '-m', 'Released main'])
  git(seed, ['push', 'origin', 'main'])
  git(seed, ['checkout', '-b', 'dev'])
  await fs.writeFile(join(seed, DATA_PIN_PATH), source)
  await fs.writeFile(join(seed, ARTWORK_PIN_PATH), artworkSource + '// Dev-only helper retained\n')
  await fs.writeFile(join(seed, 'application.txt'), 'unreleased dev feature\n')
  git(seed, ['add', '.'])
  git(seed, ['commit', '-m', 'Dev-only feature'])
  git(seed, ['push', 'origin', 'dev'])
  git(seed, ['checkout', '-b', 'codex/data-packages', 'main'])
  await fs.writeFile(join(seed, 'feed.json'), '{}\n')
  git(seed, ['add', 'feed.json'])
  git(seed, ['commit', '-m', 'Data feed'])
  git(seed, ['push', 'origin', 'codex/data-packages'])
  const targets = ['main', 'dev', 'codex/data-packages'].map((branch, i) => ({
    branch,
    root: join(root, `checkout-${i}`),
  }))
  for (const target of targets) git(root, ['clone', '--branch', target.branch, origin, target.root])
  return { origin, seed, targets }
}

describe('daily data-only updates', { timeout: 30_000 }, () => {
  it('updates mixed branch layouts with separate allowlists and rejects duplicate pin paths', async () => {
    const { origin, targets } = await repositories()
    const main = targets[0].root
    const grouped = {
      data: 'src/shared/data-package/dataPackagePin.ts',
      artwork: 'src/shared/artwork/artworkSources.ts',
    }
    await fs.mkdir(dirname(join(main, grouped.data)), { recursive: true })
    await fs.mkdir(dirname(join(main, grouped.artwork)), { recursive: true })
    git(main, ['mv', DATA_PIN_PATH, grouped.data])
    git(main, ['mv', ARTWORK_PIN_PATH, grouped.artwork])
    git(main, [
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.com',
      'commit',
      '-m',
      'Represent released layout',
    ])
    git(main, ['push', 'origin', 'main'])
    const updates: Array<{ root: string; branch: string; commit: string }> = []
    for (const target of targets.slice(0, 2)) {
      const paths = await dataSelectionPaths(target.root)
      expect(paths).toEqual(
        target.branch === 'main' ? grouped : { data: DATA_PIN_PATH, artwork: ARTWORK_PIN_PATH },
      )
      const parent = git(target.root, ['rev-parse', 'HEAD'])
      await writeDataSelection(target.root, nextSelection)
      await writeArtworkRevision(target.root, artworkRepository, 'b'.repeat(40))
      const commit = commitDataChanges(
        target.root,
        parent,
        Object.values(paths),
        'Refresh branch-owned selections',
      )
      updates.push({ ...target, commit })
      expect(git(target.root, ['diff', '--name-only', parent, commit]).split('\n').sort()).toEqual(
        Object.values(paths).sort(),
      )
    }
    pushDataCommits(main, updates)
    expect(readDataSelection(git(origin, ['show', `main:${grouped.data}`]))).toEqual(nextSelection)
    expect(readDataSelection(git(origin, ['show', `dev:${DATA_PIN_PATH}`]))).toEqual(nextSelection)
    expect(git(origin, ['show', `main:${grouped.data}`])).toContain("updateChannel: 'production'")
    await fs.mkdir(dirname(join(main, DATA_PIN_PATH)), { recursive: true })
    await fs.writeFile(join(main, DATA_PIN_PATH), source)
    await expect(writeDataSelection(main, oldSelection)).rejects.toThrow(/one branch-owned file/)
    expect(readDataSelection(await fs.readFile(join(main, grouped.data), 'utf8'))).toEqual(
      nextSelection,
    )
  })
  it('replaces only four data values, preserving branch settings and formatting', () => {
    const next = replaceDataSelection(source, nextSelection)
    expect(readDataSelection(next)).toEqual(nextSelection)
    expect(replaceDataSelection(next, oldSelection)).toBe(source)
    expect(next).toContain("updateChannel: 'preview' as const")
    expect(replaceDataSelection(next, nextSelection)).toBe(next)
    expect(() => replaceDataSelection(source + '  artifactBytes: 1,\n', nextSelection)).toThrow()
    expect(() => replaceDataSelection(source, { ...nextSelection, packageId: 'bad' })).toThrow()
  })

  it('updates divergent branches atomically without importing dev code or creating merge commits', async () => {
    const { origin, targets } = await repositories()
    const parents = targets.map(({ root }) => git(root, ['rev-parse', 'HEAD']))
    for (const { root } of targets) assertCleanCheckout(root)
    for (const { root } of targets.slice(0, 2)) {
      await writeDataSelection(root, nextSelection)
      await writeArtworkRevision(root, artworkRepository, 'b'.repeat(40))
    }
    await fs.writeFile(join(targets[2].root, 'feed.json'), '{"new":true}\n')
    const updates = targets.map((target, i) => ({
      ...target,
      commit: commitDataChanges(
        target.root,
        parents[i],
        i === 2 ? ['feed.json'] : [DATA_PIN_PATH, ARTWORK_PIN_PATH],
        'Update real metadata',
      ),
    }))
    pushDataCommits(targets[0].root, updates)
    for (let i = 0; i < updates.length; i++) {
      expect(git(origin, ['rev-parse', updates[i].branch])).toBe(updates[i].commit)
      expect(git(origin, ['show', '-s', '--format=%P', updates[i].commit])).toBe(parents[i])
    }
    expect(git(origin, ['show', 'main:application.txt'])).toBe('released main code')
    expect(git(origin, ['show', 'dev:application.txt'])).toBe('unreleased dev feature')
    expect(git(origin, ['show', `main:${DATA_PIN_PATH}`])).toContain("updateChannel: 'production'")
    expect(git(origin, ['show', `dev:${DATA_PIN_PATH}`])).toContain("updateChannel: 'preview'")
    expect(git(origin, ['show', `main:${ARTWORK_PIN_PATH}`])).not.toContain('Dev-only helper')
    expect(git(origin, ['show', `dev:${ARTWORK_PIN_PATH}`])).toContain('Dev-only helper retained')
    for (const branch of ['main', 'dev'])
      expect(
        readArtworkSelection(git(origin, ['show', `${branch}:${ARTWORK_PIN_PATH}`])).revision,
      ).toBe('b'.repeat(40))
    expect(
      commitDataChanges(targets[0].root, updates[0].commit, [DATA_PIN_PATH], 'No change'),
    ).toBe(updates[0].commit)
  })

  it('rejects accidentally staged code before making a data commit', async () => {
    const { targets } = await repositories()
    const root = targets[0].root,
      parent = git(root, ['rev-parse', 'HEAD'])
    await writeDataSelection(root, nextSelection)
    await fs.writeFile(join(root, 'application.txt'), 'unexpected code\n')
    git(root, ['add', 'application.txt'])
    expect(() => commitDataChanges(root, parent, [DATA_PIN_PATH], 'Update')).toThrow(/allowlist/)
    expect(git(root, ['rev-parse', 'HEAD'])).toBe(parent)
  })

  it('leaves every remote branch unchanged when a concurrent dev push races publication', async () => {
    const { origin, seed, targets } = await repositories()
    const parents = targets.map(({ root }) => git(root, ['rev-parse', 'HEAD']))
    for (const { root } of targets.slice(0, 2)) await writeDataSelection(root, nextSelection)
    await fs.writeFile(join(targets[2].root, 'feed.json'), '{"new":true}\n')
    const updates = targets.map((target, i) => ({
      ...target,
      commit: commitDataChanges(
        target.root,
        parents[i],
        [i === 2 ? 'feed.json' : DATA_PIN_PATH],
        'Update metadata',
      ),
    }))
    git(seed, ['checkout', 'dev'])
    await fs.writeFile(join(seed, 'application.txt'), 'another dev feature\n')
    git(seed, ['add', 'application.txt'])
    git(seed, ['commit', '-m', 'Concurrent work'])
    git(seed, ['push', 'origin', 'dev'])
    const concurrent = git(origin, ['rev-parse', 'dev'])
    expect(() => pushDataCommits(targets[0].root, updates)).toThrow()
    expect(git(origin, ['rev-parse', 'main'])).toBe(parents[0])
    expect(git(origin, ['rev-parse', 'dev'])).toBe(concurrent)
    expect(git(origin, ['rev-parse', 'codex/data-packages'])).toBe(parents[2])
  })
})

describe('daily artwork selection', () => {
  it('changes only the revision literal and preserves branch-owned URL code', () => {
    const next = replaceArtworkRevision(artworkSource, artworkRepository, 'b'.repeat(40))
    expect(readArtworkSelection(next)).toEqual({
      repository: artworkRepository,
      revision: 'b'.repeat(40),
    })
    expect(replaceArtworkRevision(next, artworkRepository, 'a'.repeat(40))).toBe(artworkSource)
    expect(() =>
      replaceArtworkRevision(artworkSource, 'other/repository', 'b'.repeat(40)),
    ).toThrow()
    expect(() => replaceArtworkRevision(artworkSource, artworkRepository, 'main')).toThrow()
    expect(() =>
      readArtworkSelection(artworkSource + `  revision: '${'a'.repeat(40)}',\n`),
    ).toThrow()
  })

  it('publishes artwork-only commits without changing metadata or the data-feed branch', async () => {
    const { origin, targets } = await repositories()
    const feedParent = git(origin, ['rev-parse', 'codex/data-packages'])
    const updates: Array<{ root: string; branch: string; commit: string }> = []
    for (const target of targets.slice(0, 2)) {
      const parent = git(target.root, ['rev-parse', 'HEAD'])
      await writeArtworkRevision(target.root, artworkRepository, 'b'.repeat(40))
      const commit = commitDataChanges(
        target.root,
        parent,
        [DATA_PIN_PATH, ARTWORK_PIN_PATH],
        'Update artwork source',
      )
      expect(git(target.root, ['diff', '--name-only', parent, commit])).toBe(ARTWORK_PIN_PATH)
      updates.push({ ...target, commit })
    }
    pushDataCommits(targets[0].root, updates)
    expect(git(origin, ['rev-parse', 'codex/data-packages'])).toBe(feedParent)
    expect(readDataSelection(git(origin, ['show', `main:${DATA_PIN_PATH}`]))).toEqual(oldSelection)
    expect(git(origin, ['show', 'main:application.txt'])).toBe('released main code')
    expect(git(origin, ['show', 'dev:application.txt'])).toBe('unreleased dev feature')
  })

  it('checks immutable upstream history and image directories without downloading artwork', async () => {
    const requests: string[] = []
    const fetchImpl: typeof fetch = async (input) => {
      const url = String(input)
      requests.push(url)
      if (url.endsWith('/git/ref/heads/main'))
        return Response.json({ object: { sha: 'b'.repeat(40) } })
      if (url.includes('/compare/')) return Response.json({ status: 'ahead' })
      return Response.json([
        { name: 'operators', type: 'dir' },
        { name: 'integrated-strategies', type: 'dir' },
        { name: 'current.json', type: 'file' },
      ])
    }
    const revision = await fetchArtworkRevision(artworkRepository, fetchImpl)
    await validateArtworkAdvance(
      artworkRepository,
      ['a'.repeat(40), 'a'.repeat(40)],
      revision,
      fetchImpl,
    )
    expect(requests).toHaveLength(3)
    expect(requests.every((url) => url.startsWith('https://api.github.com/'))).toBe(true)
    await validateArtworkAdvance(artworkRepository, [revision], revision, fetchImpl)
    expect(requests).toHaveLength(3)
    await expect(
      validateArtworkAdvance(artworkRepository, ['a'.repeat(40)], revision, async () =>
        Response.json({ status: 'behind' }),
      ),
    ).rejects.toThrow(/advance/)
    await expect(
      validateArtworkAdvance(artworkRepository, ['a'.repeat(40)], revision, async (input) =>
        Response.json(String(input).includes('/compare/') ? { status: 'ahead' } : []),
      ),
    ).rejects.toThrow(/directories/)
    await expect(
      fetchArtworkRevision(artworkRepository, async () =>
        Response.json({ object: { sha: 'main' } }),
      ),
    ).rejects.toThrow(/revision/)
    await expect(
      fetchArtworkRevision(artworkRepository, async () => new Response('', { status: 503 })),
    ).rejects.toThrow(/failed/)
  })
})

describe('daily PRTS detection', () => {
  const url =
    'https://prts.wiki/api.php?action=cargoquery&format=json&tables=char_obtain&fields=_pageName%3Dname%2CcnOnlineTime%3DreleaseDate&limit=500&offset=0&order_by=_pageName'
  const row = { title: { name: 'Test operator', releaseDate: '2026-12-01' } }
  function snapshot(body: string): DataPackageInputSnapshot {
    return {
      formatVersion: 1,
      generatedAt: '2026-12-01T00:00:00Z',
      sources: {
        gamedataCommit: 'a'.repeat(40),
        releaseMetadataCommit: 'b'.repeat(40),
      },
      inputs: [
        {
          url,
          sha256: createHash('sha256').update(body).digest('hex'),
          bytes: Buffer.byteLength(body),
        },
      ],
    }
  }
  it('detects PRTS-only edits and accepts unchanged responses', async () => {
    const body = JSON.stringify({ cargoquery: [row] })
    expect(await publishedDatesChanged(snapshot(body), async () => new Response(body))).toBe(false)
    expect(
      await publishedDatesChanged(
        snapshot(body),
        async () => new Response(body.replace('12-01', '12-02')),
      ),
    ).toBe(true)
  })
  it('checks newly added pages and rejects failed, malformed, or empty responses', async () => {
    const body = JSON.stringify({ cargoquery: [row] }),
      requests: string[] = []
    expect(
      await publishedDatesChanged(snapshot(body), async (input) => {
        requests.push(String(input))
        return new Response(
          JSON.stringify({
            cargoquery: requests.length === 1 ? Array(500).fill(row) : [row],
          }),
        )
      }),
    ).toBe(true)
    expect(requests).toHaveLength(2)
    expect(requests[1]).toContain('offset=500')
    await expect(
      publishedDatesChanged(snapshot(body), async () => new Response('', { status: 503 })),
    ).rejects.toThrow(/failed/)
    await expect(
      publishedDatesChanged(snapshot(body), async () => new Response('{}')),
    ).rejects.toThrow(/Malformed/)
    await expect(
      publishedDatesChanged(snapshot(body), async () => new Response('{"cargoquery":[]}')),
    ).rejects.toThrow(/empty/)
  })
})

describe('protected-main CI gate', () => {
  const options = {
    repository: 'AK-RANDOM/zoot-dispatcher-arknights',
    token: 'test-only-token',
    branch: 'codex/daily-data-test',
    commit: 'a'.repeat(40),
    pause: async () => {},
  }
  it('dispatches the exact candidate and waits for its successful validate job', async () => {
    const requests: Array<{ url: string; body?: string }> = []
    let polls = 0
    await validateCandidateOnGitHub({
      ...options,
      fetchImpl: async (input, init) => {
        const url = String(input)
        requests.push({ url, body: init?.body as string | undefined })
        if (url.endsWith('/dispatches')) return new Response(null, { status: 204 })
        if (url.includes('/statuses/')) return Response.json({}, { status: 201 })
        if (url.endsWith('/jobs'))
          return Response.json({
            jobs: [{ name: 'validate', conclusion: 'success' }],
          })
        polls++
        return Response.json({
          workflow_runs: [
            {
              id: 99,
              head_sha: 'b'.repeat(40),
              head_branch: options.branch,
              status: 'completed',
              conclusion: 'success',
            },
            {
              id: 100,
              head_sha: options.commit,
              head_branch: options.branch,
              status: polls === 1 ? 'in_progress' : 'completed',
              conclusion: 'success',
            },
          ],
        })
      },
    })
    expect(JSON.parse(requests[0].body!)).toEqual({ ref: options.branch })
    expect(polls).toBe(2)
    expect(requests.at(-2)?.url).toContain('/actions/runs/100/jobs')
    expect(requests.at(-1)?.url).toContain(`/statuses/${options.commit}`)
    expect(JSON.parse(requests.at(-1)!.body!)).toEqual({
      state: 'success',
      context: 'validate',
      target_url: `https://github.com/${options.repository}/actions/runs/100`,
      description: 'Existing CI validate job passed for this exact data candidate.',
    })
  })
  it('rejects failed CI and successful runs that skipped the required job', async () => {
    for (const conclusion of ['failure', 'success']) {
      const statusWrites: string[] = []
      await expect(
        validateCandidateOnGitHub({
          ...options,
          fetchImpl: async (input) => {
            const url = String(input)
            if (url.includes('/statuses/')) statusWrites.push(url)
            if (url.endsWith('/dispatches')) return new Response(null, { status: 204 })
            if (url.endsWith('/jobs')) return Response.json({ jobs: [] })
            return Response.json({
              workflow_runs: [
                {
                  id: 100,
                  head_sha: options.commit,
                  head_branch: options.branch,
                  status: 'completed',
                  conclusion,
                },
              ],
            })
          },
        }),
      ).rejects.toThrow(conclusion === 'failure' ? /CI failed/ : /required validate/)
      expect(statusWrites).toEqual([])
    }
  })
  it('rejects a failed status attestation after real CI passes', async () => {
    await expect(
      validateCandidateOnGitHub({
        ...options,
        fetchImpl: async (input) => {
          const url = String(input)
          if (url.endsWith('/dispatches')) return new Response(null, { status: 204 })
          if (url.endsWith('/jobs'))
            return Response.json({
              jobs: [{ name: 'validate', conclusion: 'success' }],
            })
          if (url.includes('/statuses/')) return new Response('', { status: 403 })
          return Response.json({
            workflow_runs: [
              {
                id: 100,
                head_sha: options.commit,
                head_branch: options.branch,
                status: 'completed',
                conclusion: 'success',
              },
            ],
          })
        },
      }),
    ).rejects.toThrow(/GitHub CI request failed \(403\)/)
  })
})

describe('artwork prerequisite for daily metadata', () => {
  const since = '2026-12-24T05:17:00.000Z'
  const success = {
    head_branch: 'main',
    created_at: since,
    status: 'completed',
    conclusion: 'success',
    html_url: 'https://github.com/AK-RANDOM/zoot-artwork/actions/runs/123',
  }

  it('uses the corresponding artwork slot and a rolling hour for manual runs', () => {
    const now = new Date('2026-12-24T05:27:00Z')
    expect(artworkSyncSince('7 5 * * *', now)).toBe('2026-12-24T05:00:00.000Z')
    expect(artworkSyncSince('27 5 * * *', now)).toBe(since)
    expect(artworkSyncSince('27 5 * * *', new Date('2026-12-25T01:00:00Z'))).toBe(since)
    expect(artworkSyncSince('', now)).toBe('2026-12-24T04:27:00.000Z')
    expect(() => artworkSyncSince('unexpected', now)).toThrow(/Unknown metadata schedule/)
  })

  it('waits through stale, wrong-branch, queued and running results', async () => {
    const previous = { ...success, created_at: '2026-12-24T05:00:00Z' }
    const next = { ...success, created_at: '2026-12-24T05:20:00Z' }
    const snapshots = [
      [previous, { ...success, head_branch: 'dev' }],
      [success, { ...next, status: 'queued', conclusion: null }],
      [success, { ...next, status: 'in_progress', conclusion: null }],
      [success, next],
    ]
    let pauses = 0
    await waitForArtworkMirror({
      since,
      fetchImpl: async (url) => {
        expect(String(url)).toContain('zoot-artwork/actions/workflows/sync.yml/runs?branch=main')
        return Response.json({ workflow_runs: snapshots.shift() })
      },
      pause: async () => {
        expect(++pauses).toBeLessThan(4)
      },
    })
    expect(pauses).toBe(3)
  })

  it('ignores stale queued runs and accepts a fresh retry of a previous run', async () => {
    const stale = { ...success, created_at: '2026-12-16T04:54:47Z' }
    await waitForArtworkMirror({
      since,
      fetchImpl: async () =>
        Response.json({
          workflow_runs: [
            { ...stale, status: 'queued', conclusion: null },
            { ...stale, run_started_at: since },
          ],
        }),
      pause: async () => {
        throw new Error('A stale queue entry blocked a fresh sync')
      },
    })
  })

  it.each(['failure', 'cancelled', 'skipped'])(
    'blocks publication after %s despite an earlier success',
    async (conclusion) => {
      await expect(
        waitForArtworkMirror({
          since,
          fetchImpl: async () =>
            Response.json({
              workflow_runs: [
                success,
                { ...success, created_at: '2026-12-24T05:28:00Z', conclusion },
              ],
            }),
        }),
      ).rejects.toThrow('Artwork sync failed: ' + conclusion)
    },
  )

  it('fails closed when sync status cannot be verified', async () => {
    await expect(waitForArtworkMirror({ since, timeoutMs: 0 })).rejects.toThrow(/Timed out/)
    await expect(
      waitForArtworkMirror({
        since,
        fetchImpl: async () => new Response('', { status: 403 }),
      }),
    ).rejects.toThrow(/403/)
  })
})
