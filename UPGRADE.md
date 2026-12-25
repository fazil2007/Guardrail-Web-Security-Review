# Guardrail 3.0

Save follow-up plans, assign priorities, track overdue tasks and export CSV.

Up to 30 plans can be stored on this device. Raw header values are excluded. Completing a task does not change the original assessment.

## Demo in VS Code

Open this folder with Node.js 24 installed. Press F5 or run `node server.mjs`.

Enter Demo, load the sample and save a follow-up plan. Change one task to Done.

**Expected result**

The completed count increases. The original report stays unchanged.

## Verification

Run `node --test test.mjs` in this folder. Tests use temporary or sample records.
