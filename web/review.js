export const checks = [
  [
    'SQL injection · Bind values',
    'All variable SQL values are passed separately using prepared statements or bound ORM parameters.',
  ],
  [
    'SQL injection · Identifiers',
    'Any variable column names or sort directions are chosen from a fixed allowlist.',
  ],
  [
    'XSS · Render text',
    'User text goes through automatic contextual escaping or is assigned using textContent.',
  ],
  [
    'XSS · Rich content',
    'Any intentionally allowed HTML goes through a maintained sanitiser before display.',
  ],
  [
    'XSS · Links',
    'User-supplied links are restricted to the schemes and destinations permitted by the app.',
  ],
]
const rules = [
  [
    'Strict-Transport-Security',
    'HTTPS persistence',
    (v) => /(^|;)\s*max-age\s*=\s*[1-9]\d*\s*(;|$)/i.test(v),
    'Review a positive HSTS lifetime after testing HTTPS for the entire intended scope.',
  ],
  [
    'Content-Security-Policy',
    'Script policy',
    (v) => {
      const list = v.split(';').map((s) => s.trim())
      const src =
        list.find((x) => /^script-src\s/i.test(x)) ||
        list.find((x) => /^default-src\s/i.test(x))
      return (
        !!src && !/unsafe-inline|unsafe-eval|\*|data:|https?:\s*$/i.test(src)
      )
    },
    'Review a restrictive script policy. Evaluate nonces or hashes and test in report-only mode first.',
  ],
  [
    'X-Content-Type-Options',
    'MIME handling',
    (v) => v.toLowerCase() === 'nosniff',
    'Serve the correct Content-Type and set X-Content-Type-Options to nosniff.',
  ],
  [
    'Referrer-Policy',
    'Referrer privacy',
    (v) =>
      /^(no-referrer|same-origin|strict-origin|strict-origin-when-cross-origin)$/i.test(
        v,
      ),
    'Choose a policy that limits sharing the full URL with other sites.',
  ],
  [
    'X-Frame-Options',
    'Embedding',
    (v, d) =>
      /^(deny|sameorigin)$/i.test(v) ||
      /(^|;)\s*frame-ancestors\s+'(none|self)'\s*(;|$)/i.test(
        d.get('content-security-policy') || '',
      ),
    'If embedding is not required, consider a CSP frame-ancestors policy that disallows it.',
  ],
]
export function review(raw) {
  const fields = new Map()
  for (const line of raw.split(/\r?\n/)) {
    const i = line.indexOf(':')
    if (i < 1) continue
    const name = line.slice(0, i).trim().toLowerCase()
    if (!/^[a-z0-9-]+$/.test(name)) continue
    const value = line.slice(i + 1).trim()
    fields.set(name, fields.has(name) ? 'duplicate' : value)
  }
  if (!fields.size) throw Error('Paste response headers in Name: value format.')
  return rules.map(([field, label, fn, action]) => {
    const value = fields.get(field.toLowerCase()) || ''
    const matches = fn(value, fields)
    return {
      field,
      label,
      status: matches ? 'Baseline met' : value ? 'Review' : 'Missing',
      action: matches
        ? 'Recognised by the basic policy check. Verify that it fits your application.'
        : action,
    }
  })
}
