export declare const DEFAULT_PRODUCTION_URL = "https://api.ecosy.pro";
export interface TokenSummaryParams {
    chain: string;
    address: string;
}
export interface TokenAuditParams {
    chain: string;
    address: string;
    paymentSignature?: string;
}
export declare class VektorScanClient {
    private baseUrl;
    constructor(baseUrl?: string);
    getBaseUrl(): string;
    getSummary(params: TokenSummaryParams): Promise<any>;
    getAudit(params: TokenAuditParams): Promise<any>;
}
