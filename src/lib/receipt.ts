/**
 * Receipt generation for MobiPOS (Phase 4).
 *
 * Builds HTML receipts (A4 invoice + 58mm / 80mm thermal layouts), renders
 * them to PDF files with expo-print, and shares them with expo-sharing or
 * WhatsApp deep links (expo-linking).
 *
 * Security: receipts show selling prices only. Buying prices, margins and
 * supplier info never appear on a receipt.
 */

import * as Printing from "expo-print";
import * as Sharing from "expo-sharing";
import * as Linking from "expo-linking";

import { formatMoney } from "@/types";
import { getShopSettings } from "@/db/repositories/shop-settings";
import { getCustomerById } from "@/db/repositories/customers";
import type { SaleWithItems } from "@/db/repositories/sales";

export type ReceiptLayout = "a4" | "thermal58" | "thermal80";

const LAYOUT_WIDTH_MM: Record<ReceiptLayout, number> = {
  a4: 210,
  thermal58: 58,
  thermal80: 80,
};

/** Normalize a Pakistani mobile number to international format (+92 …). */
export function normalizeWhatsappNumber(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, "");

  if (digits.startsWith("0092")) return "+92" + digits.slice(4);
  if (digits.startsWith("92")) return "+92" + digits.slice(2);
  if (digits.startsWith("0")) return "+92" + digits.slice(1);
  if (digits.length === 10) return "+92" + digits;
  return "+" + digits;
}

/** WhatsApp deep link (wa.me). WhatsApp Business opens the same link. */
export function whatsappUrl(phone: string, text: string): string {
  return `https://wa.me/${normalizeWhatsappNumber(phone)}?text=${encodeURIComponent(text)}`;
}

/** Escape text for safe insertion into receipt HTML. */
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[c] ?? c;
  });
}

/** Format an ISO timestamp for receipt display (Pakistan locale). */
function formatReceiptDate(iso: string): string {
  return new Date(iso).toLocaleString("en-PK", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Display label for a payment method. */
function formatPaymentMethod(method: string): string {
  const labels: Record<string, string> = {
    cash: "Cash",
    easypaisa: "Easypaisa",
    jazzcash: "JazzCash",
    bank_transfer: "Bank transfer",
    card: "Card",
    credit: "Credit / Udhaar",
  };
  return labels[method] ?? method;
}

/** Status chip style key. */
function statusKey(status: string): "paid" | "partial" | "credit" | "other" {
  return status === "paid" || status === "partial" || status === "credit"
    ? status
    : "other";
}

/** Build the receipt HTML for a sale. */
export async function buildReceiptHtml(params: {
  sale: SaleWithItems;
  layout: ReceiptLayout;
}): Promise<string> {
  const { sale, layout } = params;
  const widthMm = LAYOUT_WIDTH_MM[layout];
  const thermal = layout !== "a4";

  const shop = await getShopSettings();
  const customer = sale.customerId ? await getCustomerById(sale.customerId) : null;

  const itemsHtml = sale.items
    .map(
      (item) => `
    <tr>
      <td>
        ${escapeHtml(item.productName ?? "Item")}
        ${item.serializedDeviceId ? " <span class=\"serial\">(serialized device)</span>" : ""}
      </td>
      <td class="text-center">${item.quantity}</td>
      <td class="text-right">${formatMoney(item.unitPrice)}</td>
      <td class="text-right">${formatMoney(item.totalPrice)}</td>
    </tr>`
    )
    .join("");

  const shopMeta = [shop?.address, shop?.phone, shop?.whatsappNumber ? `WhatsApp: ${shop.whatsappNumber}` : ""]
    .filter(Boolean)
    .join("  •  ");

  const css = `
    @page { size: ${widthMm}mm auto; margin: 0; }
    * { box-sizing: border-box; }
    body {
      font-family: Helvetica, Arial, sans-serif;
      font-size: ${thermal ? "10px" : "11px"};
      color: #0F172A;
      line-height: 1.4;
      margin: 0;
    }
    .receipt {
      width: 100%;
      max-width: ${widthMm}mm;
      margin: 0 auto;
      padding: ${thermal ? "3mm 2mm" : "10mm 12mm"};
    }
    .header { text-align: center; border-bottom: ${thermal ? "2px" : "3px"} double #0F766E; padding-bottom: 4px; margin-bottom: 7px; }
    .shop-name { font-weight: 800; font-size: ${thermal ? "15px" : "21px"}; letter-spacing: 0.4px; }
    .shop-meta { font-size: ${thermal ? "8.5px" : "11px"}; color: #475569; white-space: pre-line; }
    .invoice-meta {
      display: flex;
      justify-content: space-between;
      font-size: ${thermal ? "8.5px" : "11px"};
      margin: 5px 0 2px 0;
    }
    .invoice-no { font-weight: 800; color: #0F766E; }
    .customer {
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 5px 8px;
      margin: 7px 0;
      font-size: ${thermal ? "8.5px" : "11px"};
    }
    table { width: 100%; border-collapse: collapse; margin: 7px 0; }
    th {
      text-align: left;
      font-size: ${thermal ? "8px" : "10px"};
      color: #64748B;
      padding: 4px 6px;
      border-bottom: 2px solid #0F766E;
    }
    td { padding: 4.5px 6px; border-bottom: 1px solid #E2E8F0; font-size: ${thermal ? "9px" : "11px"}; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .serial { color: #0F766E; font-weight: 700; font-size: 80%; }
    .totals { margin-top: 9px; border-top: 2px solid #0F172A; padding-top: 7px; }
    .totals tr { border: none; }
    .totals td { padding: 4px 6px; border: none; font-size: ${thermal ? "9px" : "11px"}; }
    .total-row { font-weight: 800; font-size: ${thermal ? "12px" : "14px"}; border-top: 1px solid #0F172A; padding-top: 8px; }
    .payment-line { margin-top: 8px; font-size: ${thermal ? "8.5px" : "10px"}; color: #475569; }
    .confidential { font-size: ${thermal ? "7.5px" : "9px"}; color: #94A3B8; text-align: center; margin-top: 6px; }
    .footer {
      margin-top: 10px;
      font-size: ${thermal ? "8px" : "10px"};
      color: #64748B;
      text-align: center;
      border-top: 1px dashed #CBD5E1;
      padding-top: 6px;
      white-space: pre-line;
    }
    .chip-paid { color: #10B981; font-weight: 700; }
    .chip-partial { color: #B45309; font-weight: 700; }
    .chip-credit { color: #DC2626; font-weight: 700; }
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Invoice ${escapeHtml(sale.invoiceNumber)}</title>
<style>${css}</style>
</head>
<body>
  <div class="receipt">
    <div class="header">
      <div class="shop-name">${escapeHtml(shop?.shopName ?? "MobiPOS")}</div>
      <div class="shop-meta">${escapeHtml(shopMeta)}</div>
    </div>

    <div class="invoice-meta">
      <div><span class="invoice-no">Invoice ${escapeHtml(sale.invoiceNumber)}</span></div>
      <div>${formatReceiptDate(sale.createdAt)}</div>
    </div>

    <div class="customer">
      <div style="font-weight: 700">${escapeHtml(customer?.name ?? "Walk-in customer")}</div>
      ${customer?.phone ? `<div>📞 ${escapeHtml(customer.phone)}</div>` : ""}
      ${customer?.address ? `<div>📍 ${escapeHtml(customer.address)}</div>` : ""}
    </div>

    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th class="text-center">Qty</th>
          <th class="text-right">Unit price</th>
          <th class="text-right">Total</th>
        </tr>
      </thead>
      <tbody>${itemsHtml}</tbody>
    </table>

    <div class="totals">
      <tr><td>Subtotal</td><td class="text-right">${formatMoney(sale.subtotal)}</td></tr>
      ${sale.discount > 0 ? `<tr><td>Discount</td><td class="text-right">- ${formatMoney(sale.discount)}</td></tr>` : ""}
      <tr><td>Amount received</td><td class="text-right">${formatMoney(sale.amountPaid)}</td></tr>
      <tr><td>Amount due</td><td class="text-right">${formatMoney(sale.amountDue)}</td></tr>
      <tr class="total-row"><td>Total</td><td class="text-right">${formatMoney(sale.total)}</td></tr>
    </div>

    <div class="payment-line">
      Payment: <strong>${formatPaymentMethod(sale.paymentMethod)}</strong> &nbsp;•&nbsp;
      Status: <span class="chip-${statusKey(sale.paymentStatus)}">${sale.paymentStatus.replace(/_/g, " ")}</span>
    </div>

    <div class="confidential">
      Customer receipt — selling prices only. Buying prices are never shown on receipts.
    </div>

    <div class="footer">
      ${escapeHtml(shop?.warrantyPolicy ?? "")}<br />
      ${escapeHtml(shop?.receiptFooter ?? "Thank you for shopping with us!")}
    </div>
  </div>
</body>
</html>`;
}

/** Render receipt HTML to a PDF file via expo-print; returns the file URI. */
export async function printReceiptToFile(html: string): Promise<string> {
  const result = await Printing.printToFileAsync({ html });
  return result.uri;
}

/** Share a file (e.g. PDF receipt) through the system share sheet. */
export async function shareFile(uri: string, options: { dialogTitle?: string; mimeType?: string } = {}): Promise<void> {
  await Sharing.shareAsync(uri, {
    dialogTitle: options.dialogTitle ?? "Share receipt",
    mimeType: options.mimeType ?? "application/pdf",
  });
}

/**
 * Share a receipt summary with a customer over WhatsApp.
 * Opens wa.me (WhatsApp / WhatsApp Business). Falls back to a plain text share
 * if WhatsApp cannot be opened.
 */
export async function shareReceiptViaWhatsApp(params: {
  phone: string;
  text: string;
}): Promise<void> {
  const url = whatsappUrl(params.phone, params.text);
  let supported = false;
  try {
    supported = await Linking.canOpenURL(url);
  } catch {
    supported = false;
  }
  if (supported) {
    await Linking.openURL(url);
  } else {
    await Sharing.shareAsync(params.text, { dialogTitle: "Share receipt" });
  }
}
