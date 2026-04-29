#!/usr/bin/env node

import fs from 'fs/promises';
import path from 'path';
import { ingestManual } from '../src/lib/rag.js';

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log('Usage: npm run ingest <pdf1> [pdf2...]');
  process.exit(1);
}

async function main() {
  console.log('🚀 Ingesting manuals...');
  
  for (const pdfPath of args) {
    try {
      const buffer = await fs.readFile(pdfPath);
      await ingestManual(new File([buffer], path.basename(pdfPath)));
      console.log(`✅ ${path.basename(pdfPath)} → chroma.db`);
    } catch (error) {
      console.error(`❌ ${path.basename(pdfPath)}:`, error);
    }
  }
  
  console.log('✨ chroma.db ready. npm run build');
}

main();