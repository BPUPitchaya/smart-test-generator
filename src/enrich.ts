import { DescribedElement } from './types';

const ACTION_LINE = /\.(click|fill|check|selectOption)\(/;
const NAME_PATTERN = /name:\s*['"]([^'"]+)['"]/;
const TEXT_PATTERN = /getByText\(\s*['"]([^'"]+)['"]/;
const PLACEHOLDER_PATTERN = /getByPlaceholder\(\s*['"]([^'"]+)['"]/;

function extractLabel(line: string): string | null {
  const name = line.match(NAME_PATTERN);
  if (name) return name[1];
  const text = line.match(TEXT_PATTERN);
  if (text) return text[1];
  const placeholder = line.match(PLACEHOLDER_PATTERN);
  if (placeholder) return placeholder[1];
  return null;
}

function findMatch(label: string, elements: DescribedElement[]): DescribedElement | undefined {
  const needle = label.toLowerCase();
  return elements.find((el) => el.text.toLowerCase() === needle || el.text.toLowerCase().includes(needle));
}

/**
 * Walks a Playwright-codegen-generated spec file line by line. For each
 * action line it recognizes, it inserts a comment with the plain-English
 * description from the scan, and for submit-like actions, a TODO assertion
 * placeholder. It never fabricates an assertion it can't verify — guessing
 * exact expected post-action state would just produce a flaky test.
 */
export function enrichGeneratedTest(source: string, elements: DescribedElement[]): string {
  const lines = source.split('\n');
  const output: string[] = [];

  for (const line of lines) {
    if (ACTION_LINE.test(line)) {
      const label = extractLabel(line);
      const match = label ? findMatch(label, elements) : undefined;
      const indent = line.match(/^\s*/)?.[0] ?? '';

      if (match) {
        output.push(`${indent}// ${match.description}`);
      }
      output.push(line);
      if (match && /submits|form/.test(match.description)) {
        output.push(`${indent}// TODO: assert the expected outcome of this submit (e.g. success message, redirect, or new list item)`);
      }
      continue;
    }
    output.push(line);
  }

  return output.join('\n');
}
