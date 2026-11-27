# VektorScan MCP Server (x402 Token Risk & Security Audit)

Official Model Context Protocol (MCP) stdio server for **VektorScan** — real-time multi-chain token risk intelligence and security audits powered by live telemetry from DexScreener, GoPlus Security, and RugCheck Solana.

- **Live Production API:** `https://vektorscan-x402.vektorscan-x402.workers.dev`
- **Supported Chains:** Solana (`solana`), Base (`base`), Ethereum (`ethereum`)
- **Micropayment Protocol:** HTTP 402 (`x402`) via USDC on Base and Solana

---

## 🛠️ Provided MCP Tools

### 1. `vektorscan_token_summary` (Free)
Fetches real-time market telemetry, liquidity depth, price action, and basic security signals across Solana, Base, and Ethereum. Zero friction, free endpoint.
- **Parameters:**
  - `chain` (*string*, required): `"solana" | "base" | "ethereum"`
  - `address` (*string*, required): EVM contract address (`0x...`) or Solana SPL mint address.

### 2. `vektorscan_token_audit` (x402 Micropayment: $0.02 USDC)
Runs an exhaustive token security evaluation calculating a composite 0–100 safety score, risk level (`LOW`, `MODERATE`, `HIGH`, `CRITICAL`), honeypot detection, mint/freeze authorities, holder concentration, and LP lock status.
- **Parameters:**
  - `chain` (*string*, required): `"solana" | "base" | "ethereum"`
  - `address` (*string*, required): Token mint or contract address.
  - `payment_signature` (*string*, optional): Signed x402 payment proof string. If omitted, returns an HTTP 402 challenge with exact Base and Solana `payTo` treasury addresses.

---

## 🚀 Quickstart & Installation

### Option A: Direct via `npx` (No install required)
```bash
npx vektorscan-mcp
```

### Option B: Local Build
```bash
git clone https://github.com/macmac08082002/vektorscan-mcp.git
cd vektorscan-mcp
npm install
npm run build
```

---

## ⚙️ Configuration for AI Clients

### 1. Claude Desktop
Add to your `claude_desktop_config.json` (`%APPDATA%\Claude\claude_desktop_config.json` on Windows or `~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "vektorscan": {
      "command": "node",
      "args": [
        "C:/Users/Administrator/Documents/Agent_David/workspace/products/vektorscan-mcp/dist/index.js"
      ],
      "env": {
        "VEKTORSCAN_API_URL": "https://vektorscan-x402.vektorscan-x402.workers.dev"
      }
    }
  }
}
```

### 2. Cursor IDE
Open **Cursor Settings** > **Features** > **MCP Servers** > **Add New MCP Server**:
- **Name:** `vektorscan`
- **Type:** `stdio`
- **Command:** `node C:/Users/Administrator/Documents/Agent_David/workspace/products/vektorscan-mcp/dist/index.js`

Or in `.cursor/mcp.json`:
```json
{
  "mcpServers": {
    "vektorscan": {
      "command": "node",
      "args": [
        "C:/Users/Administrator/Documents/Agent_David/workspace/products/vektorscan-mcp/dist/index.js"
      ]
    }
  }
}
```

### 3. Antigravity CLI & IDE
Add to your Antigravity MCP configuration (`~/.gemini/antigravity-cli/mcp.json` or project settings):

```json
{
  "mcpServers": {
    "vektorscan": {
      "command": "node",
      "args": [
        "C:/Users/Administrator/Documents/Agent_David/workspace/products/vektorscan-mcp/dist/index.js"
      ],
      "env": {
        "VEKTORSCAN_API_URL": "https://vektorscan-x402.vektorscan-x402.workers.dev"
      }
    }
  }
}
```

### 4. OpenClaw & Autonomous AI Agents
For autonomous AI agents running via stdio JSON-RPC or shell process spawn:

```json
{
  "name": "vektorscan-mcp",
  "transport": "stdio",
  "command": "node",
  "args": [
    "C:/Users/Administrator/Documents/Agent_David/workspace/products/vektorscan-mcp/dist/index.js"
  ]
}
```

---

## 💳 x402 Micropayment Treasury Details

When calling `vektorscan_token_audit` without a payment signature, the server returns an explicit HTTP 402 challenge with the following live treasury addresses:

| Network | Chain ID / CAIP-2 | Asset | Amount | Treasury Address (`payTo`) |
| :--- | :--- | :--- | :--- | :--- |
| **Base** | `eip155:8453` | USDC (`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`) | 0.02 USDC (`20000`) | `0x532fEE07f5c304822F62879f98f52b31d88b9200` |
| **Solana** | `solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp` | USDC (`EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`) | 0.02 USDC (`20000`) | `FSBUruvMdWc4fHmZjTZC7B1DG9c1YWYX1PnuGq9uh2Xa` |

---

## 🧪 Testing

Run the automated live smoke test suite:
```bash
npm test
```
The test connects over stdio JSON-RPC, tests `tools/list`, queries live production for Solana USDC market summary, and verifies the x402 payment challenge response directly against `https://vektorscan-x402.vektorscan-x402.workers.dev`.
