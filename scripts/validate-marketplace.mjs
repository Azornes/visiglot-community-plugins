#!/usr/bin/env node
// Zero-dependency validator for Visiglot Community Plugins marketplace.json and QuickJS extensions.
// Verifies JSON schema, version/URL parity between marketplace.json and every manifest.json,
// unique IDs per category, and ESM syntax of every provider.js without executing plugin code.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import vm from 'node:vm';

const RAW_BASE = 'https://raw.githubusercontent.com/Azornes/visiglot-community-plugins/main';
const CATEGORIES = [
  { dir: 'ocr', singular: 'ocr' },
  { dir: 'translators', singular: 'translator' },
];

function checkEsmSyntax(source, label) {
  if (typeof vm.SourceTextModule === 'function') {
    new vm.SourceTextModule(source, { identifier: label });
    return;
  }
  const res = spawnSync(process.execPath, ['--input-type=module', '--check'], {
    input: source,
    encoding: 'utf8',
  });
  if (res.status !== 0) {
    throw new Error((res.stderr || res.stdout || 'ESM syntax error').trim().split(/\r?\n/)[0]);
  }
}

function main() {
  const root = process.cwd();
  const errors = [];
  const marketplacePath = path.join(root, 'marketplace.json');

  if (!fs.existsSync(marketplacePath)) {
    throw new Error('Missing marketplace.json at repository root');
  }
  const marketplace = JSON.parse(fs.readFileSync(marketplacePath, 'utf8'));
  if (!marketplace || typeof marketplace.name !== 'string' || !marketplace.name.trim()) {
    errors.push('marketplace.json: "name" must be a non-empty string');
  }
  if (!Array.isArray(marketplace.plugins) || marketplace.plugins.length === 0) {
    errors.push('marketplace.json: "plugins" must be a non-empty array');
  }

  const indexMap = new Map();
  for (const item of marketplace.plugins || []) {
    if (!item || typeof item !== 'object') {
      errors.push('marketplace.json: plugin entry must be an object');
      continue;
    }
    for (const field of ['id', 'name', 'version', 'category', 'manifestUri']) {
      if (typeof item[field] !== 'string' || !item[field].trim()) {
        errors.push(`marketplace.json (${item.id || '?'}): "${field}" must be a non-empty string`);
      }
    }
    const key = `${item.category}:${String(item.id || '').toLowerCase()}`;
    if (indexMap.has(key)) {
      errors.push(`marketplace.json: duplicate entry "${key}"`);
    } else {
      indexMap.set(key, item);
    }
  }

  const seenDiskKeys = new Set();
  for (const cat of CATEGORIES) {
    const catPath = path.join(root, 'extensions', cat.dir);
    if (!fs.existsSync(catPath) || !fs.statSync(catPath).isDirectory()) {
      errors.push(`Missing extensions/${cat.dir}/ directory`);
      continue;
    }
    const dirs = fs
      .readdirSync(catPath, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();

    for (const dirName of dirs) {
      const label = `extensions/${cat.dir}/${dirName}`;
      const manifestPath = path.join(catPath, dirName, 'manifest.json');
      const providerPath = path.join(catPath, dirName, 'provider.js');

      if (!fs.existsSync(manifestPath)) {
        errors.push(`${label}: missing manifest.json`);
        continue;
      }
      if (!fs.existsSync(providerPath)) {
        errors.push(`${label}: missing provider.js`);
        continue;
      }

      let manifest;
      try {
        manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      } catch (err) {
        errors.push(`${label}: invalid manifest.json (${err.message})`);
        continue;
      }

      const expectedManifestUri = `${RAW_BASE}/extensions/${cat.dir}/${dirName}/manifest.json`;
      const expectedPayloadUri = `${RAW_BASE}/extensions/${cat.dir}/${dirName}/provider.js`;

      for (const field of ['id', 'name', 'version']) {
        if (typeof manifest[field] !== 'string' || !manifest[field].trim()) {
          errors.push(`${label}/manifest.json: "${field}" must be a non-empty string`);
        }
      }
      if (manifest.type !== cat.singular) {
        errors.push(`${label}/manifest.json: expected type="${cat.singular}", got ${JSON.stringify(manifest.type)}`);
      }
      if (manifest.manifestUri !== expectedManifestUri) {
        errors.push(`${label}/manifest.json: manifestUri mismatch (expected ${expectedManifestUri})`);
      }
      if (manifest.payloadUri !== expectedPayloadUri) {
        errors.push(`${label}/manifest.json: payloadUri mismatch (expected ${expectedPayloadUri})`);
      }

      const key = `${cat.singular}:${String(manifest.id || '').toLowerCase()}`;
      if (seenDiskKeys.has(key)) {
        errors.push(`${label}: duplicate extension id "${key}"`);
      }
      seenDiskKeys.add(key);

      const indexed = indexMap.get(key);
      if (!indexed) {
        errors.push(`${label}: missing corresponding entry in marketplace.json`);
      } else {
        if (indexed.version !== manifest.version) {
          errors.push(`${label}: version mismatch (marketplace=${indexed.version}, manifest=${manifest.version})`);
        }
        if (indexed.manifestUri !== expectedManifestUri) {
          errors.push(`${label}: marketplace manifestUri mismatch (expected ${expectedManifestUri})`);
        }
      }

      const source = fs.readFileSync(providerPath, 'utf8');
      if (!source.trim()) {
        errors.push(`${label}/provider.js: file is empty`);
      } else {
        try {
          checkEsmSyntax(source, `${label}/provider.js`);
        } catch (err) {
          errors.push(`${label}/provider.js: ESM syntax error (${err.message})`);
        }
      }
    }
  }

  for (const key of indexMap.keys()) {
    if (!seenDiskKeys.has(key)) {
      errors.push(`marketplace.json: orphaned entry "${key}" has no matching folder under extensions/`);
    }
  }

  if (errors.length > 0) {
    console.error(`Marketplace validation FAILED (${errors.length} error(s)):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`Marketplace validation passed (${seenDiskKeys.size} extension(s) verified, 1:1 parity with marketplace.json).`);
}

main();
