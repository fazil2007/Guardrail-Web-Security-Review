import { read, save, dateKey } from './ui.js'
import { makePlan, shown, planCSV } from './plans.js'
import { app, $, $$, html, icon, download, notice, empty } from './ui.js'
import { snapshot, compare, actions } from './compare.js'
import { csv } from './ui.js'
import { review, checks } from './review.js'
app.innerHTML = `<div class="top"><div><h1>Review web protections</h1><p>Check saved response headers and record your application controls.</p></div><span class="tag">${icon('lock-keyhole')} Offline review</span></div><section class="panel stack section3" id="plans"></section><div class="grid" style="align-items:start"><div class="stack">
<form class="panel stack" id="input"><div class="row between"><h2>Response headers</h2><button type="button" id="sample" class="soft mini">Use sample</button></div>
<label>Project name<input maxlength="65" placeholder="My web app" id="title"></label>
<label>Headers from your HTTPS response<textarea required id="raw" rows="7" maxlength="32000" placeholder="Content-Type: text/html"></textarea></label><small>Remove cookies, tokens and personal data before pasting. Raw values are excluded from the report.</small><div class="row between"><label class="btn outline">${icon('file-up')} Load .txt<input type="file" accept=".txt" id="file" hidden></label><button>${icon('shield-check')} Check headers</button></div></form>
<section class="panel stack"><h2>Code review</h2><p>Record what you verified in your own implementation.</p>${checks.map(([name, desc], i) => `<div class="line stack"><label>${name}<small style="font-weight:400">${desc}</small><select class="reviewDecision"><option>Not reviewed</option><option>Confirmed</option><option>Needs work</option><option>Not applicable</option></select></label></div>`).join('')}</section></div>
<section class="panel stack"><div class="row between"><h2>Review report</h2><button class="outline mini" id="export" disabled>${icon('download')} JSON</button></div><div class="stack toolstrip"><label class="btn outline mini">Compare earlier report<input id="baseline" type="file" accept=".json" hidden></label><div id="diff" aria-live="polite"></div><button id="removeBase" class="quiet mini" hidden>Clear comparison</button></div><div id="output"></div><div class="line stack" id="todo" hidden><h2>Follow-up list</h2><div id="tasks"></div><button id="newPlan">Save follow-up plan</button><button id="saveTasks" class="outline">Download tasks CSV</button></div><p class="line small">Header checks cannot establish whether SQL injection or XSS is possible. The code review records your own assessment. No requests are sent to a target.</p></section></div>`
let rows,
  baseline,
  baseName = ''
const assignments = new Map()
const manualRows = () =>
  checks.map(([title], i) => ({
    title,
    status: $$('main .reviewDecision')[i].value,
  }))
function tracker() {
  const current = rows ? snapshot(rows, manualRows()) : null
  $('#removeBase').hidden = !baseline
  const changes = baseline && current ? compare(baseline, current) : null
  $('#diff').innerHTML = baseline
    ? `<strong>${html(baseName)}</strong>` +
      (changes
        ? `<p>${changes.length} changed out of 10 checks</p>` +
          changes
            .map(
              (r) =>
                `<div class="line"><b>${html(r.label)}</b><p>${r.old} to ${r.status}</p><span class="tag">${r.change}</span></div>`,
            )
            .join('')
        : '<p>Run the current review to compare.</p>')
    : '<small>Load an earlier Guardrail JSON export to compare all ten decisions.</small>'
  $('#todo').hidden = !current
  if (!current) return
  const open = actions(current)
  $('#newPlan').disabled = $('#saveTasks').disabled = !open.length
  $('#tasks').innerHTML =
    open
      .map(
        (r, i) =>
          `<div class="stack line"><b>${html(r.label)} · ${r.status}</b><div class="grid"><label>Owner<input maxlength="60" data-owner="${i}" value="${html(assignments.get(r.label)?.owner || '')}"></label><label>Due date<input type="date" data-due="${i}" value="${html(assignments.get(r.label)?.due || '')}"></label></div></div>`,
      )
      .join('') || '<p>No open items on this checklist.</p>'
  $('#tasks').oninput = (e) => {
    const i = e.target.dataset.owner ?? e.target.dataset.due
    if (i == null) return
    assignments.set(open[i].label, {
      owner: document.querySelector('[data-owner="' + i + '"]').value,
      due: document.querySelector('[data-due="' + i + '"]').value,
    })
  }
  $('#saveTasks').onclick = () =>
    csv('Guardrail-tasks.csv', [
      ['Control', 'Status', 'Owner', 'Due date'],
      ...open.map((r) => [
        r.label,
        r.status,
        assignments.get(r.label)?.owner || '',
        assignments.get(r.label)?.due || '',
      ]),
    ])
}
$('#baseline').onchange = async (e) => {
  const f = e.target.files[0]
  if (!f) return
  e.target.value = ''
  try {
    if (f.size > 64000) throw Error()
    const p = JSON.parse(await f.text())
    baseline = snapshot(p.headers, p.manual)
    baseName = f.name
    tracker()
  } catch {
    notice('Select a valid Guardrail report under 64 KB.')
  }
}
$('#removeBase').onclick = () => {
  baseline = null
  tracker()
}
function paint() {
  tracker()
  $('#export').disabled = !rows
  const manual = $$('main .reviewDecision').map((x) => x.value)
  $('#output').innerHTML =
    (rows
      ? `<div class="panel tint"><div class="number">${rows.filter((r) => r.status === 'Baseline met').length} / 5</div><p>Header checks met</p></div><div class="list">${rows.map((r) => `<div><div class="row between"><strong>${r.label}</strong><span class="tag ${r.status === 'Baseline met' ? '' : 'attention'}">${r.status}</span></div><small>${r.field}</small><p>${r.action}</p></div>`).join('')}</div>`
      : empty(
          'No review yet',
          'Load the sample or paste headers from your own project.',
          'file-check',
        )) +
    `<div class="line"><b>Manual checks</b><p>${manual.filter((x) => x === 'Confirmed').length} confirmed · ${manual.filter((x) => x === 'Needs work').length} need work · ${manual.filter((x) => x === 'Not reviewed').length} pending</p></div>`
}
$('#raw').oninput = () => {
  rows = null
  paint()
}
$('#sample').onclick = () => {
  $('#raw').value =
    "HTTP/2 200\nContent-Type: text/html\nContent-Security-Policy: default-src 'self'; frame-ancestors 'none'\nX-Content-Type-Options: nosniff\nReferrer-Policy: strict-origin-when-cross-origin"
  $('#input').requestSubmit()
}
$('#file').onchange = async (e) => {
  const f = e.target.files[0]
  if (!f) return
  if (f.size > 32000) return notice('Use a file smaller than 32 KB.')
  $('#raw').value = await f.text()
  rows = null
  paint()
}
$('#input').onsubmit = (e) => {
  e.preventDefault()
  try {
    rows = review($('#raw').value)
    paint()
  } catch (x) {
    notice(x.message)
  }
}
$$('main .reviewDecision').forEach((x) => (x.onchange = paint))
$('#export').onclick = () =>
  download(
    'Guardrail.json',
    JSON.stringify(
      {
        project: $('#title').value,
        date: new Date().toISOString(),
        scope: 'Offline header baseline and self-reported controls only',
        headers: rows,
        manual: checks.map(([title], i) => ({
          title,
          status: $$('main .reviewDecision')[i].value,
        })),
      },
      null,
      2,
    ),
    'application/json',
  )
paint()

let plans = read('plans', []),
  index = 0,
  view = 'All'
const stages = ['To do', 'In progress', 'Done']
function options(values, current) {
  return values
    .map(
      (x) => `<option ${x === current ? 'selected' : ''}>${html(x)}</option>`,
    )
    .join('')
}
function commit(next) {
  if (save('plans', next)) {
    plans = next
    paintPlans()
  }
}
function paintPlans() {
  const plan = plans[index],
    panel = $('#plans')
  if (!plan) {
    panel.innerHTML =
      '<div class="row between"><h2>Follow-up plans</h2><small>Save a report as a plan. Raw headers stay out of saved plans.</small></div>'
    return
  }
  const today = dateKey(),
    done = shown(plan.tasks, 'Done', today).length
  panel.innerHTML = `<div class="row between"><h2>Follow-up plans</h2><div class="row"><button class="mini outline" id="planCSV">Export plan</button><button id="removePlan" class="mini danger">Remove plan</button></div></div>
 <div class="grid"><label>Saved plan<select id="planList">${plans.map((p, i) => `<option value="${i}" ${i === index ? 'selected' : ''}>${html(p.name)} · ${new Date(p.created).toLocaleString()}</option>`).join('')}</select></label><label>Show tasks<select id="planFilter">${options(['All', ...stages, 'Overdue'], view)}</select></label></div>
 <div class="row between"><b>${done} of ${plan.tasks.length} done</b><span class="badge3">${shown(plan.tasks, 'Overdue', today).length} overdue</span></div>
 <progress value="${done}" max="${plan.tasks.length}" aria-label="Completed follow-ups"></progress>
 <div id="planRows" class="list scroll">${
   shown(plan.tasks, view, today)
     .map(
       (x) =>
         `<div class="task" data-index="${plan.tasks.indexOf(x)}"><div><b>${html(x.label)}</b><p>${html(x.status)}</p></div><label>Owner<input name="owner" maxlength="60" value="${html(x.owner)}"></label><label>Due date<input type="date" name="due" value="${html(x.due)}"></label><label>Priority<select name="priority">${options(['High', 'Normal', 'Low'], x.priority)}</select></label><label>Stage<select name="stage">${options(stages, x.stage)}</select></label></div>`,
     )
     .join('') || '<p>No matching tasks.</p>'
 }</div>
 <small>Edits stay on this device. The original review remains unchanged.</small>`
  $('#planList').onchange = (e) => {
    index = +e.target.value
    view = 'All'
    paintPlans()
  }
  $('#planFilter').onchange = (e) => {
    view = e.target.value
    paintPlans()
  }
  $('#planCSV').onclick = () => csv('Follow-up.csv', planCSV(plan))
  $('#removePlan').onclick = () => {
    if (confirm('Remove this local plan?')) {
      const next = plans.filter((_, i) => i !== index)
      index = 0
      view = 'All'
      commit(next)
    }
  }
  $('#planRows').onchange = (e) => {
    const field = e.target.name,
      task = +e.target.closest('.task').dataset.index,
      next = structuredClone(plans)
    next[index].tasks[task][field] = e.target.value.trim()
    if (field === 'owner') {
      if (save('plans', next)) plan.tasks[task][field] = e.target.value.trim()
    } else commit(next)
  }
}
$('#newPlan').onclick = () => {
  if (!rows) return
  try {
    if (plans.length >= 30)
      throw Error('Remove an old plan before saving another.')
    const plan = makePlan(
      $('#title').value,
      actions(snapshot(rows, manualRows())),
      assignments,
    )
    index = 0
    view = 'All'
    commit([plan, ...plans])
    $('#plans').scrollIntoView({ block: 'start' })
  } catch (e) {
    notice(e.message)
  }
}
paintPlans()
