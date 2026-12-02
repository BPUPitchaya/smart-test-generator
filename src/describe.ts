import { DescribedElement, ScannedElement } from './types';

const SUBMIT_WORDS = ['submit', 'save', 'sign in', 'log in', 'login', 'register', 'checkout', 'confirm', 'continue'];
const DESTRUCTIVE_WORDS = ['delete', 'remove', 'cancel', 'clear'];
const NAV_WORDS = ['home', 'back', 'next', 'menu'];

function describeButtonOrLink(el: ScannedElement): string {
  const text = el.text.toLowerCase();
  const context = el.nearbyContext.toLowerCase();

  if (el.kind === 'link' && el.attributes.href) {
    return `navigates to "${el.attributes.href}"${el.text ? ` (labeled "${el.text}")` : ''}`;
  }

  if (SUBMIT_WORDS.some((w) => text.includes(w))) {
    return context
      ? `submits the "${el.nearbyContext}" form (button says "${el.text}")`
      : `submits a form (button says "${el.text}")`;
  }

  if (DESTRUCTIVE_WORDS.some((w) => text.includes(w))) {
    return `performs a destructive action: "${el.text}" — likely removes or clears something`;
  }

  if (NAV_WORDS.some((w) => text.includes(w))) {
    return `navigation control: "${el.text}"`;
  }

  return el.text ? `triggers an action labeled "${el.text}"` : 'triggers an unlabeled action — needs manual inspection';
}

function describeInput(el: ScannedElement): string {
  const hint = el.attributes.placeholder || el.attributes['aria-label'] || el.attributes.name || el.text;
  if (el.kind === 'checkbox') {
    return hint ? `checkbox/toggle for "${hint}"` : 'an unlabeled checkbox or toggle';
  }
  if (el.attributes.type === 'password') return 'a password input field';
  if (el.attributes.type === 'email') return 'an email input field';
  return hint ? `text input for "${hint}"` : 'an unlabeled text input';
}

export function describeElement(el: ScannedElement): string {
  switch (el.kind) {
    case 'button':
    case 'link':
      return describeButtonOrLink(el);
    case 'textbox':
    case 'checkbox':
      return describeInput(el);
    case 'select':
      return el.text ? `dropdown for "${el.text}"` : 'an unlabeled dropdown';
    default:
      return el.text ? `interactive element: "${el.text}"` : 'an unlabeled interactive element';
  }
}

export function describeAll(elements: ScannedElement[]): DescribedElement[] {
  return elements.map((el) => ({ ...el, description: describeElement(el) }));
}
