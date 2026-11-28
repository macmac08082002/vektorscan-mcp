import { Tool } from "@modelcontextprotocol/sdk/types.js";
import { VektorScanClient } from "./api-client.js";
export declare const TOOLS: Tool[];
export declare function executeTool(name: string, args: Record<string, any> | undefined, client: VektorScanClient): Promise<string>;
