import { checks, review } from './review.js'
const keys = review('Content-Type: text/html').map((r) => r.label)
const statuses = ['Not reviewed', 'Confirmed', 'Needs work', 'Not applicable']
export function snapshot(headers, manual) {
  if (headers?.length !== keys.length || manual?.length !== checks.length)
    throw Error('Incomplete report.')
  return [
    ...keys.map((label, i) => {
      const item = headers[i]
      if (
        item?.label !== label ||
        !['Baseline met', 'Review', 'Missing'].includes(item.status)
      )
        throw Error('Unknown header result.')
      return { label, status: item.status }
    }),
    ...checks.map(([label], i) => {
      if (manual[i]?.title !== label || !statuses.includes(manual[i].status))
        throw Error('Invalid manual review.')
      return { label, status: manual[i].status }
    }),
  ]
}
export function compare(before, after) {
  const good = (x) => ['Confirmed', 'Baseline met'].includes(x)
  return after
    .map((r, i) => {
      const old = before[i].status
      const change =
        old === r.status
          ? 'Same'
          : r.status === 'Not applicable' || old === 'Not applicable'
            ? 'Scope changed'
            : good(r.status)
              ? 'Now met'
              : good(old)
                ? 'Recheck'
                : 'Changed'
      return { ...r, old, change }
    })
    .filter((item) => item.change !== 'Same')
}
export function actions(rows) {
  return rows.filter(
    (row) =>
      !['Baseline met', 'Confirmed', 'Not applicable'].includes(row.status),
  )
}
