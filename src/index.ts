import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema
} from "@modelcontextprotocol/sdk/types.js";
import { loadConfig } from "./config";
import { parseCookieTsv } from "./heb/cookies";
import { createHebClient } from "./heb/client";
import { buildToolRouter } from "./server";

const config = loadConfig(process.env);
const cookieHeader = parseCookieTsv(config.cookieTsv);
const client = createHebClient({ cookieHeader });

const server = new Server(
  { name: "heb-mcp", version: "0.1.0" },
  { capabilities: { tools: {} } }
);
const transport = new StdioServerTransport();

const router = buildToolRouter({
  client,
  storeId: config.storeId,
  shoppingContext: config.shoppingContext
});

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: router.tools
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const result = await router.callTool(
    request.params.name,
    (request.params.arguments ?? {}) as Record<string, unknown>
  );
  return {
    content: [{ type: "text", text: JSON.stringify(result) }]
  };
});

await server.connect(transport);
