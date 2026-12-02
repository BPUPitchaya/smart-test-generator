import { chromium } from 'playwright';
import { ElementKind, ScannedElement, ScanReport } from './types';

const INTERACTIVE_SELECTOR = [
  'button',
  'a[href]',
  'input',
  'select',
  'textarea',
  '[role="button"]',
  '[role="link"]',
  '[role="checkbox"]',
  '[onclick]',
].join(', ');

function classify(tag: string, type: string, role: string): ElementKind {
  if (role === 'button' || tag === 'button') return 'button';
  if (role === 'link' || tag === 'a') return 'link';
  if (tag === 'select') return 'select';
  if (tag === 'input' && (type === 'checkbox' || type === 'radio')) return 'checkbox';
  if (tag === 'input' || tag === 'textarea') return 'textbox';
  return 'other';
}

/**
 * Scans a single page and extracts every interactive element, with enough
 * context (nearest labeled ancestor, surrounding text) to later generate a
 * plain-English description and a stable selector.
 */
export async function scanPage(url: string): Promise<ScanReport> {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded' });

  const raw = await page.evaluate((selector) => {
    const nodes = Array.from(document.querySelectorAll(selector));

    function nearestContext(el: Element): string {
      let current: Element | null = el;
      for (let depth = 0; depth < 6 && current; depth++) {
        current = current.parentElement;
        if (!current) break;
        const tag = current.tagName.toLowerCase();
        if (['form', 'nav', 'header', 'footer', 'section', 'article'].includes(tag)) {
          const heading = current.querySelector('h1, h2, h3, legend');
          return (heading?.textContent || current.getAttribute('aria-label') || tag).trim().slice(0, 80);
        }
      }
      return '';
    }

    function buildSelector(el: Element): string {
      const testId = el.getAttribute('data-testid') || el.getAttribute('data-test');
      if (testId) return `[data-testid="${testId}"]`;
      if (el.id) return `#${el.id}`;
      const tag = el.tagName.toLowerCase();
      const siblings = Array.from(el.parentElement?.children || []).filter(
        (s) => s.tagName === el.tagName
      );
      if (siblings.length === 1) return tag;
      const idx = siblings.indexOf(el);
      return `${tag}:nth-of-type(${idx + 1})`;
    }

    return nodes.map((el, index) => {
      const tag = el.tagName.toLowerCase();
      const type = (el as HTMLInputElement).type || '';
      const role = el.getAttribute('role') || (tag === 'a' ? 'link' : tag === 'button' ? 'button' : '');
      const text = (el.textContent || el.getAttribute('aria-label') || (el as HTMLInputElement).placeholder || '')
        .trim()
        .replace(/\s+/g, ' ')
        .slice(0, 120);

      const attributes: Record<string, string> = {};
      for (const attr of ['href', 'name', 'placeholder', 'aria-label', 'type']) {
        const value = el.getAttribute(attr);
        if (value) attributes[attr] = value;
      }

      return {
        index,
        tag,
        type,
        role,
        text,
        attributes,
        selector: buildSelector(el),
        nearbyContext: nearestContext(el),
      };
    });
  }, INTERACTIVE_SELECTOR);

  await browser.close();

  const elements: ScannedElement[] = raw.map((r) => ({
    index: r.index,
    kind: classify(r.tag, r.type, r.role),
    role: r.role || r.tag,
    text: r.text,
    selector: r.selector,
    attributes: r.attributes,
    nearbyContext: r.nearbyContext,
  }));

  return { url, scannedAt: new Date().toISOString(), elements };
}
