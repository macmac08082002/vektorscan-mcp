const SUPPORTED_CHAINS = new Set(["solana", "base", "ethereum"]);
export const TOOLS = [
    {
        name: "vektorscan_token_summary",
        description: "Fetch live token market summary, liquidity telemetry, and security indicators (DexScreener, GoPlus Security, RugCheck) across Solana, Base, and Ethereum. Free endpoint with zero authentication required.",
        inputSchema: {
            type: "object",
            properties: {
                chain: {
                    type: "string",
                    enum: ["solana", "base", "ethereum"],
                    description: "Target blockchain network: 'solana', 'base', or 'ethereum'.",
                },
                address: {
                    type: "string",
                    description: "Token mint/contract address (EVM 0x... or Solana Base58 SPL mint).",
                },
            },
            required: ["chain", "address"],
        },
    },
    {
        name: "vektorscan_token_audit",
        description: "Run comprehensive 0-100 token risk audit & on-chain security evaluation powered by VektorScan x402 API. Micropayment price: $0.02 USDC. If payment_signature is omitted, returns HTTP 402 challenge with exact Base & Solana payTo addresses. If payment_signature is provided, returns full composite safety score, risk level (LOW/MODERATE/HIGH/CRITICAL), honeypot, mint authority, and holder concentration analysis.",
        inputSchema: {
            type: "object",
            properties: {
                chain: {
                    type: "string",
                    enum: ["solana", "base", "ethereum"],
                    description: "Target blockchain network: 'solana', 'base', or 'ethereum'.",
                },
                address: {
                    type: "string",
                    description: "Token mint/contract address (EVM 0x... or Solana Base58 SPL mint).",
                },
                payment_signature: {
                    type: "string",
                    description: "Optional x402 payment signature string or base64 JSON payload. Leave blank to receive payment instructions and treasury payTo addresses.",
                },
            },
            required: ["chain", "address"],
        },
    },
];
export async function executeTool(name, args, client) {
    if (!args) {
        throw new Error("Missing arguments for tool execution");
    }
    const chain = String(args.chain || "").trim().toLowerCase();
    const address = String(args.address || "").trim();
    if (!chain || !address) {
        throw new Error("Both 'chain' and 'address' parameters are required.");
    }
    if (!SUPPORTED_CHAINS.has(chain)) {
        throw new Error(`Unsupported chain '${chain}'. Supported chains: solana, base, ethereum.`);
    }
    if (name === "vektorscan_token_summary") {
        const res = await client.getSummary({ chain, address });
        return JSON.stringify(res, null, 2);
    }
    if (name === "vektorscan_token_audit") {
        const paymentSignature = args.payment_signature
            ? String(args.payment_signature).trim()
            : undefined;
        const res = await client.getAudit({ chain, address, paymentSignature });
        return JSON.stringify(res, null, 2);
    }
    throw new Error(`Unknown tool name: ${name}`);
}
//# sourceMappingURL=tools.js.map