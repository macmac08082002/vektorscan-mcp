export const DEFAULT_PRODUCTION_URL = "https://api.ecosy.pro";
const REQUEST_TIMEOUT_MS = 20_000;
const USER_AGENT = "vektorscan-mcp/1.0.1";
export class VektorScanClient {
    baseUrl;
    constructor(baseUrl) {
        this.baseUrl = (baseUrl ||
            process.env.VEKTORSCAN_API_URL ||
            DEFAULT_PRODUCTION_URL).replace(/\/+$/, "");
    }
    getBaseUrl() {
        return this.baseUrl;
    }
    async getSummary(params) {
        const url = new URL(`${this.baseUrl}/api/free/token-summary`);
        url.searchParams.set("chain", params.chain.trim().toLowerCase());
        url.searchParams.set("address", params.address.trim());
        const res = await fetch(url.toString(), {
            method: "GET",
            headers: {
                Accept: "application/json",
                "User-Agent": USER_AGENT,
            },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        const body = (await res.json().catch(() => null));
        if (!res.ok) {
            return {
                status: "error",
                statusCode: res.status,
                error: body?.error || `Request failed with status ${res.status}`,
                details: body,
            };
        }
        return body;
    }
    async getAudit(params) {
        const url = new URL(`${this.baseUrl}/api/x402/token-audit`);
        url.searchParams.set("chain", params.chain.trim().toLowerCase());
        url.searchParams.set("address", params.address.trim());
        const headers = {
            Accept: "application/json",
            "User-Agent": USER_AGENT,
        };
        if (params.paymentSignature) {
            headers["PAYMENT-SIGNATURE"] = params.paymentSignature;
            headers["X-PAYMENT"] = params.paymentSignature;
        }
        const res = await fetch(url.toString(), {
            method: "GET",
            headers,
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        const paymentRequiredHeader = res.headers.get("PAYMENT-REQUIRED");
        const paymentResponseHeader = res.headers.get("PAYMENT-RESPONSE");
        const body = (await res.json().catch(() => null));
        if (res.status === 402) {
            return {
                status: "payment_required",
                statusCode: 402,
                instruction: "VektorScan full token security audit requires an x402 micropayment of $0.02 USDC. Send 0.02 USDC to either the Base or Solana treasury wallet listed below, then pass the signed transaction payload via payment_signature to unlock the full 0-100 audit report.",
                priceUsd: "$0.02 USDC",
                priceAtomic: "20000",
                treasuryWallets: {
                    base: {
                        network: "eip155:8453",
                        usdcContract: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
                        payTo: "0x532fEE07f5c304822F62879f98f52b31d88b9200",
                        amountAtomic: "20000",
                    },
                    solana: {
                        network: "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp",
                        usdcMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
                        payTo: "FSBUruvMdWc4fHmZjTZC7B1DG9c1YWYX1PnuGq9uh2Xa",
                        amountAtomic: "20000",
                    },
                },
                raw402Challenge: body,
                paymentRequiredHeader: paymentRequiredHeader || undefined,
            };
        }
        if (!res.ok) {
            return {
                status: "error",
                statusCode: res.status,
                error: body?.error || `Request failed with status ${res.status}`,
                details: body,
            };
        }
        return {
            status: "success",
            statusCode: 200,
            settlementResponse: paymentResponseHeader || undefined,
            audit: body,
        };
    }
}
//# sourceMappingURL=api-client.js.map