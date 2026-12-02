import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enrichGeneratedTest } from './enrich';
import { DescribedElement } from './types';

const elements: DescribedElement[] = [
  {
    index: 0,
    kind: 'button',
    role: 'button',
    text: 'Sign in',
    selector: '#signin',
    attributes: {},
    nearbyContext: 'Login',
    description: 'submits the "Login" form (button says "Sign in")',
  },
];

test('inserts a semantic comment above a matched click action', () => {
  const source = `await page.getByRole('button', { name: 'Sign in' }).click();`;
  const result = enrichGeneratedTest(source, elements);
  assert.match(result, /\/\/ submits the "Login" form/);
});

test('adds a TODO assertion placeholder after a submit-like action', () => {
  const source = `await page.getByRole('button', { name: 'Sign in' }).click();`;
  const result = enrichGeneratedTest(source, elements);
  assert.match(result, /TODO: assert the expected outcome/);
});

test('leaves unrelated lines untouched', () => {
  const source = `await page.goto('https://example.com');`;
  const result = enrichGeneratedTest(source, elements);
  assert.equal(result, source);
});

test('does not annotate an action with no matching scanned element', () => {
  const source = `await page.getByRole('button', { name: 'Unrelated Button' }).click();`;
  const result = enrichGeneratedTest(source, elements);
  assert.equal(result, source);
});
