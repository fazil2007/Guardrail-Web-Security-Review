# Guardrail · Web Security Review

Review HTTP headers and record SQL injection and XSS controls.

[Version 3 demo and expected output](UPGRADE.md)

## Start in VS Code

1. Extract the whole project. Open this folder in VS Code.
2. Install Node.js 24 LTS if needed ([Node.js](https://nodejs.org/)). Use a recent Chrome or Edge browser.
3. In Terminal → New Terminal, run `node server.mjs` and open http://127.0.0.1:5304. On Windows you can also double-click `Start-Windows.cmd`.
4. Run `node --test test.mjs` to run the automated tests. Stop the server with Ctrl+C.

All required runtime files for the default mode are bundled. No npm install is needed. The local server binds only to this computer. Do not serve the project root with a generic web server.

## Version 3.0

Save follow-up plans, assign priorities, track overdue tasks and export CSV.

Up to 30 plans can be stored on this device. Raw header values are excluded. Completing a task does not change the original assessment.

Use the moon or sun button to change the theme.

## Version 2 features

Save a JSON report, then compare it with another review. Assign an owner and date to outstanding items and export the follow-up list as CSV. Only selected checklist results are imported.

Owners and dates stay temporary until a plan is saved or tasks are exported. Load reports for the same project and scope. Header contents stay out of both exports. No URL scanning or automated SQL injection or XSS testing is performed.

## Try it

Use the sample for a first report. For your own project, copy the response header names and values from your saved HTTPS response, excluding private values. Run Check headers.
Record the five code review decisions separately. Export the combined JSON report.
This defensive checklist performs no network probing, payload injection or automatic SQL injection and XSS detection.

## Scope and design

The local parser normalises field names, treats duplicate policies conservatively and evaluates a small HTTPS document baseline. It includes MIME handling, framing, script sources, referrer and transport policy. It does not validate all CSP syntax, policy combinations, application routes or deployment contexts. The self-assessment is separate from the header counts. No headers persist after closing the page. The report includes your chosen project name but excludes header values.

Review these resources before changing a production setting.

- [OWASP HTTP Headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html)
- [OWASP SQL Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- [OWASP Cross Site Scripting Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)


## Code map

- `web/index.html` and `web/app.js` contain the interface. The other JavaScript modules contain the reusable algorithms.
- `web/base.css` and `web/app.css` control the responsive layout.
- `server.mjs` serves only the web directory and routes API calls to `backend.mjs`.
- `test.mjs` exercises the main logic and checks file serving.

The icons are from [Lucide](https://lucide.dev/). See `Lucide-LICENSE.txt`. This is an educational application. Review privacy, reliability and access controls before adapting it to production.
