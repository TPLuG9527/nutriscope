#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createEngineFromDataDir } from '@wholefood/core/node';
import { createWholefoodMcpServer } from './server.js';

function parseDataDirArg(argv: string[]): string | undefined {
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--data-dir' && argv[i + 1]) return argv[i + 1];
    if (argv[i].startsWith('--data-dir=')) return argv[i].slice(11);
  }
  return undefined;
}

async function main(): Promise<void> {
  const engine = createEngineFromDataDir(parseDataDirArg(process.argv.slice(2)));
  const stats = engine.getStats();
  console.error(`[nutriscope-mcp] Loaded ${stats.total_foods} foods and ${stats.evidence_details_loaded_count}/${stats.evidence_topics_count} evidence topics.`);
  await createWholefoodMcpServer(engine).connect(new StdioServerTransport());
}

main().catch((err) => { console.error('[nutriscope-mcp] Fatal startup error:', err); process.exit(1); });
