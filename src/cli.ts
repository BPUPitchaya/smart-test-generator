#!/usr/bin/env node
import { Command } from 'commander';
import * as fs from 'fs';
import { scanPage } from './scan';
import { describeAll } from './describe';
import { recordFlow } from './record';
import { enrichGeneratedTest } from './enrich';
import { DescribedElement } from './types';

const program = new Command();

program
  .name('stg')
  .description('Scans a page, describes what its elements do in plain English, and generates annotated Playwright tests.');

program
  .command('scan <url>')
  .description('Scan a page and print its interactive elements with plain-English descriptions')
  .option('-o, --out <file>', 'write the JSON report to a file instead of stdout')
  .action(async (url: string, opts: { out?: string }) => {
    const report = await scanPage(url);
    const described = describeAll(report.elements);
    const output = { ...report, elements: described };

    if (opts.out) {
      fs.writeFileSync(opts.out, JSON.stringify(output, null, 2));
      console.log(`Wrote ${described.length} elements to ${opts.out}`);
    } else {
      for (const el of described) {
        console.log(`[${el.kind}] ${el.selector}`);
        console.log(`  → ${el.description}`);
      }
      console.log(`\n${described.length} interactive elements found on ${url}`);
    }
  });

program
  .command('record <url>')
  .description('Open a browser to record a flow (via Playwright codegen), then annotate the generated test')
  .requiredOption('-o, --out <file>', 'where to write the final annotated test file')
  .option('--scan-json <file>', 'reuse a previous `scan --out` report instead of re-scanning')
  .action(async (url: string, opts: { out: string; scanJson?: string }) => {
    let described: DescribedElement[];
    if (opts.scanJson) {
      described = JSON.parse(fs.readFileSync(opts.scanJson, 'utf-8')).elements;
    } else {
      const report = await scanPage(url);
      described = describeAll(report.elements);
    }

    console.log('Opening recorder — click through your flow, then close the browser window.');
    const tmpFile = `${opts.out}.raw.ts`;
    const raw = await recordFlow(url, tmpFile);
    const enriched = enrichGeneratedTest(raw, described);

    fs.writeFileSync(opts.out, enriched);
    fs.unlinkSync(tmpFile);
    console.log(`Annotated test written to ${opts.out}`);
  });

program.parseAsync(process.argv);
