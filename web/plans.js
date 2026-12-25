export function makePlan(name, open, assignments) {
  if (!name.trim() || !open.length)
    throw Error('Enter a project name and run a review with open items.')
  return {
    name: name.trim(),
    created: new Date().toISOString(),
    tasks: open.map(({ label, status }) => ({
      label,
      status,
      owner: assignments.get(label)?.owner || '',
      due: assignments.get(label)?.due || '',
      stage: 'To do',
      priority: 'Normal',
    })),
  }
}
export function shown(tasks, filter, day) {
  const order = { High: 0, Normal: 1, Low: 2 }
  return tasks
    .filter(
      (t) =>
        filter === 'All' ||
        (filter === 'Overdue'
          ? t.stage !== 'Done' && t.due && t.due < day
          : t.stage === filter),
    )
    .sort(
      (a, b) =>
        order[a.priority] - order[b.priority] ||
        (a.due || '9999').localeCompare(b.due || '9999'),
    )
}
export const planCSV = (p) => [
  [
    'Project',
    'Control',
    'Review result',
    'Owner',
    'Due date',
    'Priority',
    'Stage',
  ],
  ...p.tasks.map((t) => [
    p.name,
    t.label,
    t.status,
    t.owner,
    t.due,
    t.priority,
    t.stage,
  ]),
]
