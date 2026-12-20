#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createEngineFromDataDir } from '@wholefood/core/node';
import { createWholefoodMcpServer } from './server.js';

function parseDataDirArg(argv: string[]): string | undefined {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--data-dir' && argv[i + 1]) {
      return argv[i + 1];
    }
    if (arg.startsWith('--data-dir=')) {
      return arg.slice('--data-dir='.length);
    }
  }
  return undefined;
}

async function main(): Promise<void> {
  const dataDir = parseDataDirArg(process.argv.slice(2));
  const engine = createEngineFromDataDir(dataDir);
  const stats = engine.getStats();

  // Never write diagnostics to stdout on a stdio MCP transport.
  console.error(
    `[nutriscope-mcp] Loaded ${stats.total_foods} foods and ${stats.evidence_details_loaded_count}/${stats.evidence_topics_count} evidence topics.`,
  );

  const server = createWholefoodMcpServer(engine);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('[nutriscope-mcp] Fatal startup error:', err);
  process.exit(1);
});
