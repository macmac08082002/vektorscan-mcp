#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { VektorScanClient } from "./api-client.js";
import { TOOLS, executeTool } from "./tools.js";

async function main() {
  const client = new VektorScanClient();
  const server = new Server(
    {
      name: "vektorscan-mcp",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: TOOLS,
    };
  });

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
      const outputText = await executeTool(name, args, client);
      return {
        content: [
          {
            type: "text",
            text: outputText,
          },
        ],
      };
    } catch (error: any) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              error: error?.message || String(error),
            }),
          },
        ],
        isError: true,
      };
    }
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("VektorScan MCP Server running on stdio (connected to live production API)");
}

main().catch((err) => {
  console.error("Fatal error in VektorScan MCP Server:", err);
  process.exit(1);
});
