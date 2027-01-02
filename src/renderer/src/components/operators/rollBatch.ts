export type RollMember = {
  ready: boolean
  covered: boolean
  release: () => void
  check?: () => void
}

// Deadline runs during the closing wipe, never as an extra hold after it.
function createBatch() {
  const members = new Set<RollMember>()
  let expired = false
  const timer = setTimeout(() => {
    expired = true
    check()
  }, 300)
  function check() {
    if (pending === batch) return
    for (const member of members) {
      if (!member.covered || (!expired && !member.ready)) return
    }
    clearTimeout(timer)
    for (const member of members) {
      member.check = undefined
      member.release()
    }
    members.clear()
  }
  const batch = { members, check }
  queueMicrotask(() => {
    pending = undefined
    check()
  })
  return batch
}

let pending: ReturnType<typeof createBatch> | undefined

// A single commit registers all participants before its microtask runs.
export function joinRoll(member: RollMember) {
  const batch = (pending ??= createBatch())
  batch.members.add(member)
  member.check = batch.check
  return () => {
    batch.members.delete(member)
    member.check = undefined
    batch.check()
  }
}
