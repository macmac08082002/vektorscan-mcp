import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const EXPECTED_API_URL = (
  process.env.VEKTORSCAN_API_URL || "https://api.ecosy.pro"
).replace(/\/+$/, "");

async function runSmokeTest() {
  console.log("=================================================");
  console.log("  VektorScan MCP Server - Live Production Smoke Test");
  console.log(`  Target API: ${EXPECTED_API_URL}`);
  console.log("=================================================\n");

  const serverScript = path.resolve(__dirname, "../dist/index.js");
  console.log(`[1/4] Spawning MCP server on stdio: node ${serverScript}`);

  // Do not force VEKTORSCAN_API_URL unless caller explicitly set it,
  // so we verify the compiled default endpoint (https://api.ecosy.pro).
  const childEnv: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (v !== undefined) {
      childEnv[k] = v;
    }
  }

  const transport = new StdioClientTransport({
    command: "node",
    args: [serverScript],
    env: childEnv,
  });

  const client = new Client(
    {
      name: "vektorscan-mcp-smoke-tester",
      version: "1.0.1",
    },
    {
      capabilities: {},
    }
  );

  try {
    await client.connect(transport);
    const serverInfo = client.getServerVersion();
    console.log(
      `[PASS] Connected via stdio JSON-RPC (serverInfo: ${serverInfo?.name}@${serverInfo?.version})\n`
    );

    if (serverInfo?.name !== "vektorscan-mcp" || serverInfo?.version !== "1.0.1") {
      throw new Error(
        `Unexpected serverInfo: ${JSON.stringify(serverInfo)} (expected vektorscan-mcp@1.0.1)`
      );
    }

    // 1. Test tools/list
    console.log("[2/4] Testing tools/list...");
    const toolsResult = await client.listTools();
    const toolNames = toolsResult.tools.map((t) => t.name);
    console.log(`[PASS] Received ${toolsResult.tools.length} tools: ${toolNames.join(", ")}`);

    if (!toolNames.includes("vektorscan_token_summary")) {
      throw new Error("Missing expected tool: vektorscan_token_summary");
    }
    if (!toolNames.includes("vektorscan_token_audit")) {
      throw new Error("Missing expected tool: vektorscan_token_audit");
    }
    console.log("[PASS] tools/list verification passed\n");

    // 2. Test vektorscan_token_summary with Solana USDC (live production)
    console.log(
      "[3/4] Calling tool: vektorscan_token_summary (Solana USDC - EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v)..."
    );
    const summaryCall = await client.callTool({
      name: "vektorscan_token_summary",
      arguments: {
        chain: "solana",
        address: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      },
    });

    const summaryContent = (summaryCall.content as any[])?.[0];
    if (!summaryContent || summaryContent.type !== "text") {
      throw new Error("Invalid tool response format for vektorscan_token_summary");
    }

    const summaryData = JSON.parse(summaryContent.text);
    console.log("[PASS] Received live token summary from production API:");
    console.log(`   - Service: ${summaryData.service}`);
    console.log(`   - Chain: ${summaryData.chain}`);
    console.log(`   - Address: ${summaryData.address}`);
    console.log(`   - Symbol: ${summaryData.token?.symbol ?? "N/A"}`);
    console.log(`   - Upgrade endpoint: ${summaryData.upgrade?.endpoint ?? "N/A"}`);

    if (summaryData.service !== "VektorScan x402 API") {
      throw new Error(`Unexpected service name: ${summaryData.service}`);
    }
    if (summaryData.chain !== "solana") {
      throw new Error(`Expected chain 'solana', got: ${summaryData.chain}`);
    }
    if (!summaryData.address.includes("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v")) {
      throw new Error(`Unexpected token address: ${summaryData.address}`);
    }
    if (
      summaryData.upgrade?.endpoint &&
      !String(summaryData.upgrade.endpoint).startsWith(EXPECTED_API_URL)
    ) {
      throw new Error(
        `Upgrade endpoint did not match ${EXPECTED_API_URL}: ${summaryData.upgrade.endpoint}`
      );
    }
    console.log("[PASS] vektorscan_token_summary live test passed\n");

    // 3. Test vektorscan_token_audit (expecting HTTP 402 challenge)
    console.log(
      "[4/4] Calling tool: vektorscan_token_audit (Solana USDC - without payment signature)..."
    );
    const auditCall = await client.callTool({
      name: "vektorscan_token_audit",
      arguments: {
        chain: "solana",
        address: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      },
    });

    const auditContent = (auditCall.content as any[])?.[0];
    if (!auditContent || auditContent.type !== "text") {
      throw new Error("Invalid tool response format for vektorscan_token_audit");
    }

    const auditData = JSON.parse(auditContent.text);
    console.log("[PASS] Received live x402 payment challenge from production API:");
    console.log(`   - Status: ${auditData.status} (HTTP ${auditData.statusCode})`);
    console.log(`   - Price: ${auditData.priceUsd}`);
    console.log(`   - Base payTo: ${auditData.treasuryWallets?.base?.payTo}`);
    console.log(`   - Solana payTo: ${auditData.treasuryWallets?.solana?.payTo}`);
    console.log(`   - Resource URL: ${auditData.raw402Challenge?.resource?.url}`);

    if (auditData.statusCode !== 402 || auditData.status !== "payment_required") {
      throw new Error(
        `Expected HTTP 402 payment_required challenge, got status ${auditData.statusCode}`
      );
    }
    if (!auditData.treasuryWallets?.base?.payTo || !auditData.treasuryWallets?.solana?.payTo) {
      throw new Error("Missing treasury payTo addresses in 402 challenge response");
    }
    if (
      !auditData.raw402Challenge?.accepts ||
      !Array.isArray(auditData.raw402Challenge.accepts)
    ) {
      throw new Error("Missing accepts array in raw402Challenge");
    }
    if (
      !String(auditData.raw402Challenge?.resource?.url || "").startsWith(EXPECTED_API_URL)
    ) {
      throw new Error(
        `Unexpected 402 resource URL: ${auditData.raw402Challenge?.resource?.url}`
      );
    }
    console.log("[PASS] vektorscan_token_audit live 402 challenge test passed\n");

    console.log("=================================================");
    console.log("ALL LIVE SMOKE TESTS PASSED (exit=0)");
    console.log("=================================================");
    await client.close();
    process.exit(0);
  } catch (err: any) {
    console.error("[FAIL] SMOKE TEST FAILED:", err);
    try {
      await client.close();
    } catch {}
    process.exit(1);
  }
}

runSmokeTest();
