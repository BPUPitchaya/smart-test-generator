import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeElement } from './describe';
import { ScannedElement } from './types';

function el(partial: Partial<ScannedElement>): ScannedElement {
  return {
    index: 0,
    kind: 'button',
    role: 'button',
    text: '',
    selector: '#x',
    attributes: {},
    nearbyContext: '',
    ...partial,
  };
}

test('describes a submit button inside a form context', () => {
  const desc = describeElement(el({ text: 'Sign in', nearbyContext: 'Login' }));
  assert.match(desc, /submits the "Login" form/);
});

test('describes a plain link by its href', () => {
  const desc = describeElement(
    el({ kind: 'link', text: 'Pricing', attributes: { href: '/pricing' } })
  );
  assert.match(desc, /navigates to "\/pricing"/);
});

test('describes a destructive action', () => {
  const desc = describeElement(el({ text: 'Delete account' }));
  assert.match(desc, /destructive/);
});

test('describes an email input', () => {
  const desc = describeElement(
    el({ kind: 'textbox', attributes: { type: 'email' } })
  );
  assert.match(desc, /email input/);
});

test('falls back to unlabeled when there is nothing to go on', () => {
  const desc = describeElement(el({ text: '' }));
  assert.match(desc, /needs manual inspection/);
});
