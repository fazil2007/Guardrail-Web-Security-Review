export const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s))
export const html = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  )
export const icon = (name, size = 19) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" class="icon"><use href="./icons.svg#${name}"/></svg>`
export const app = $('main')
const scope = document.body.dataset.id
export function read(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem(scope + '-' + k)) ?? fallback
  } catch {
    return fallback
  }
}
export function save(k, data) {
  try {
    localStorage.setItem(scope + '-' + k, JSON.stringify(data))
    return true
  } catch {
    notice(
      'Could not save on this device. Check storage space and privacy settings.',
    )
    return false
  }
}
let timer
export function notice(t) {
  const modal = $('dialog[open]')
  let e = $('#notice')
  if (modal) {
    e = modal.querySelector('.feedback') || document.createElement('p')
    e.className = 'feedback'
    e.setAttribute('role', 'status')
    modal.append(e)
  }
  e.textContent = t
  e.hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => (e.hidden = true), 5000)
}
export function download(name, contents, type = 'text/plain') {
  const url = URL.createObjectURL(
      contents instanceof Blob ? contents : new Blob([contents], { type }),
    ),
    a = document.createElement('a')
  a.download = name
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function csv(name, rows) {
  download(
    name,
    '\ufeff' +
      rows
        .map((row) =>
          row
            .map((val) => {
              const t = String(val ?? '')
              return (
                '"' +
                (
                  (typeof val === 'string' && /^\s*[=+\-@]/.test(t)
                    ? "'"
                    : '') + t
                ).replaceAll('"', '""') +
                '"'
              )
            })
            .join(','),
        )
        .join('\r\n'),
    'text/csv;charset=utf-8',
  )
}
export function dateKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function dialog(title, content) {
  const d = $('dialog')
  d.innerHTML = `<div class="row between"><h2>${html(title)}</h2><button type="button" class="quiet" aria-label="Close" id="closeDialog">${icon('x')}</button></div>${content}`
  $('#closeDialog').onclick = () => d.close()
  if (!d.open) d.showModal()
  return d
}
export async function api(path = 'state', body) {
  const opts = { headers: { 'X-Lab': '1' }, cache: 'no-store' }
  if (body !== undefined) {
    opts.method = 'POST'
    if (body instanceof File) opts.body = body
    else {
      opts.headers['Content-Type'] = 'application/json'
      opts.body = JSON.stringify(body)
    }
  }
  const r = await fetch('/api/p' + scope + '/' + path, opts)
  if ((r.headers.get('content-type') || '').includes('application/json')) {
    const data = await r.json()
    if (!r.ok) throw new Error(data.error || 'Please try again')
    return data
  }
  if (!r.ok)
    throw new Error(
      'Cannot reach the project server. Start it with node server.mjs.',
    )
  return r
}
export const field = (label, control) =>
  `<label>${html(label)}${control}</label>`
export const formData = (f) => Object.fromEntries(new FormData(f))
export function onClick(map, root = app) {
  root.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-do]')
    if (!el || el.disabled || !root.contains(el)) return
    const fn = map[el.dataset.do]
    if (typeof fn === 'function')
      try {
        await fn(el.dataset.val, el, e)
      } catch (x) {
        notice(x.message)
      }
  })
}
export function empty(heading, detail, i = 'inbox') {
  return `<div class="blank">${icon(i, 34)}<h3>${html(heading)}</h3><p>${html(detail)}</p></div>`
}
window.addEventListener('unhandledrejection', (e) =>
  notice(e.reason?.message || 'Could not complete that action.'),
)
$('#help').onclick = () =>
  dialog(document.title.split(' · ')[0], $('#guide').innerHTML)

const appearance = $('#appearance')
function setTheme(dark) {
  document.documentElement.classList.toggle('night', dark)
  appearance.setAttribute(
    'aria-label',
    dark ? 'Use light mode' : 'Use dark mode',
  )
  appearance.title = appearance.getAttribute('aria-label')
  appearance.innerHTML = icon(dark ? 'sun' : 'moon')
}
try {
  setTheme(localStorage.getItem('cselab-color') === 'night')
} catch {
  setTheme(false)
}
appearance.onclick = () => {
  const dark = !document.documentElement.classList.contains('night')
  setTheme(dark)
  try {
    localStorage.setItem('cselab-color', dark ? 'night' : 'day')
  } catch {}
}
