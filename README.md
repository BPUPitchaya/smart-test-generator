# smart-test-generator

[![CI](https://github.com/BPUPitchaya/smart-test-generator/actions/workflows/ci.yml/badge.svg)](https://github.com/BPUPitchaya/smart-test-generator/actions/workflows/ci.yml)

A CLI that scans a web page, describes what each interactive element does in plain English, and turns a recorded click-through flow into a Playwright test annotated with those descriptions — plus TODO assertion scaffolding where it matters.

## The actual point of this

Point-and-click test recorders already exist and work well — Playwright's own `codegen`, Selenium IDE, several commercial tools. This project does not try to replace them; reimplementing reliable browser remote-control from scratch would be worse than the thing that already exists.

What's missing from that tooling is a **semantic layer**: raw codegen output tells you *what was clicked*, not *what it does*. A non-technical user staring at `page.getByRole('button', { name: 'Checkout' }).click()` doesn't get any more context than they'd get from looking at the page itself.

This tool adds that layer:

1. **`scan <url>`** — crawls a single page via the accessibility tree and lists every interactive element with a stable selector and a plain-English description (e.g. `submits the "Login" form (button says "Sign in")`, `navigates to "/pricing"`).
2. **`record <url>`** — opens Playwright's own `codegen` for the user to click through a real flow, then walks the generated test and inserts the matching description as a comment above each action, plus a `TODO: assert the expected outcome` placeholder after submit-like actions.

## Honesty about what this is (and isn't)

- **Labeling is heuristic, not AI-powered**, in this version. It pattern-matches on text, role, and nearby form/section context (`describe.ts`). It gets obvious cases right ("Sign in" inside a `<form>`) and is upfront about cases it can't confidently label ("needs manual inspection").
- **It does not fabricate assertions.** Guessing the exact expected post-action state (what text appears, what changes) would just produce a test that passes for the wrong reason or flakes. Instead it leaves a `TODO` comment telling the user what to check, with the semantic context to know what that even means.
- **No-code is relative.** The user still clicks through the flow themselves (via `codegen`'s browser window) and should still fill in the TODO assertions. What this tool removes is the need to read raw selectors to understand what a recorded test is actually doing.

## Usage

```bash
npm install
npx playwright install --with-deps chromium

# List every interactive element on a page with a plain-English description
npx ts-node src/cli.ts scan https://demo.playwright.dev/todomvc/

# Record a flow and get back an annotated test file
npx ts-node src/cli.ts record https://demo.playwright.dev/todomvc/ -o tests/add-todo.spec.ts
```

## Example — `scan` output against a public demo site

```
[link] a
  → navigates to "https://todomvc.com/" (labeled "real TodoMVC app.")
[textbox] input
  → text input for "What needs to be done?"
```

## Architecture

```
src/
  scan.ts       — launches Chromium, extracts interactive elements + context via the DOM
  describe.ts   — heuristic plain-English labeling (pure function, unit tested)
  record.ts     — thin wrapper around `playwright codegen`
  enrich.ts     — annotates a generated test with descriptions + TODO assertions (pure function, unit tested)
  cli.ts        — commander-based CLI wiring it together
```

`describe.ts` and `enrich.ts` are pure functions with no browser dependency, so they're covered by fast unit tests (`npm test`, Node's built-in test runner) independent of any live site.

## Possible next steps

- Swap the heuristic labeler for an LLM call, with the heuristic version kept as a fallback when no API key is configured.
- A thin web UI showing the scanned element map before recording, instead of CLI-only output.
- Full-site crawling instead of single-page scans.
