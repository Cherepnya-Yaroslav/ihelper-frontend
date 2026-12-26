/** Provider-neutral contracts only. No bank integration is enabled by this module. */
export type BusinessPayer = {
  companyId: string;
  kind:
    | "legal_entity"
    | "sole_proprietor";
  legalName: string;
  inn: string;
  kpp?: string;
  legalAddress: string;
  contactEmail: string;
};

export type CartLine = {
  serviceId: string;
  quantity: number;
};
export type ServiceCart = {
  accountId: string;
  companyId: string;
  lines: CartLine[];
};

/** Prices are a server-approved snapshot in kopecks, not amounts supplied by the browser.
 * Budget-dependent services require an agreed quote before an invoice can be issued.
 */
export type QuotedOrder = {
  id: string;
  accountId: string;
  payer: BusinessPayer;
  currency: "RUB";
  lines: (CartLine & {
    title: string;
    unitPriceMinor: number;
    lineTotalMinor: number;
  })[];
  totals: {
    subtotalMinor: number;
    vatMinor: number;
    totalMinor: number;
  };
  quoteAcceptedAt: string;
};

export type InvoiceStatus =
  | "issued"
  | "partially_paid"
  | "paid"
  | "cancelled"
  | "expired";
export type Invoice = {
  orderId: string;
  provider: string;
  externalId: string;
  number: string;
  issuedAt: string;
  dueAt?: string;
  documentUrl: string;
  status: InvoiceStatus;
};

/** Implement after the actual invoice issuer and data exchange have been agreed. */
export interface InvoiceProvider {
  issue(
    order: QuotedOrder,
    idempotencyKey: string
  ): Promise<Invoice>;
  getStatus(
    invoice: Invoice
  ): Promise<InvoiceStatus>;
}

/** Financing is separate from invoice payment; approval never means the invoice is paid. */
export type FinancingRequest = {
  invoiceId: string;
  provider: string;
  externalId: string;
  status:
    | "pending"
    | "approved"
    | "declined"
    | "cancelled";
  applicationUrl?: string;
};
export interface InvoiceFinancingProvider {
  apply(
    invoice: Invoice,
    payer: BusinessPayer,
    idempotencyKey: string
  ): Promise<FinancingRequest>;
  getStatus(
    request: FinancingRequest
  ): Promise<
    FinancingRequest["status"]
  >;
}

export type InvoicePaymentEvent = {
  provider: string;
  externalEventId: string;
  invoiceId: string;
  amountMinor: number;
  currency: "RUB";
  occurredAt: string;
};
