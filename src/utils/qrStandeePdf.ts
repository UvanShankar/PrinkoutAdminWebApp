import QRCode from 'qrcode';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import logoWhiteUrl from '../assets/prinkout-logo-white.png';
import pMarkWhiteUrl from '../assets/prinkout-p-mark-white.png';

export interface QrStandeeInput {
  qrId: string;
  dropUrl: string;
  shopName?: string;
  city?: string;
  batchLabel?: string;
}

function drawCenteredText(
  page: any,
  text: string,
  y: number,
  font: any,
  size: number,
  color: any,
  pageWidth: number
) {
  const clean = text.replace(/[^\x20-\x7E]/g, ' ').trim();
  const width = font.widthOfTextAtSize(clean, size);
  page.drawText(clean, {
    x: Math.max(20, (pageWidth - width) / 2),
    y,
    size,
    font,
    color,
  });
}

/**
 * Generates a print-ready GPay / Paytm-style counter standee PDF (A5 pages, 1 per QR).
 * Supports both unassigned pre-printed blank nameplate standees and shop-assigned standees.
 */
export async function generateQrStandeePdfBytes(standees: QrStandeeInput[]): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const [logoBytes, pMarkBytes] = await Promise.all([
    fetch(logoWhiteUrl).then((r) => r.arrayBuffer()),
    fetch(pMarkWhiteUrl).then((r) => r.arrayBuffer()),
  ]);
  const logoImage = await pdfDoc.embedPng(logoBytes);
  const pMarkImage = await pdfDoc.embedPng(pMarkBytes);

  // A5 Portrait dimensions (points): 420 x 595
  const pageWidth = 420;
  const pageHeight = 595;

  const brandDark = rgb(0.06, 0.09, 0.16); // #0F172A
  const brandAccent = rgb(0.31, 0.27, 0.9); // #4F46E5
  const goldAccent = rgb(0.96, 0.62, 0.04); // #F59E0B
  const cardBg = rgb(0.98, 0.98, 0.96); // warm paper white
  const borderGray = rgb(0.85, 0.87, 0.91);
  const mutedText = rgb(0.39, 0.45, 0.55);
  const white = rgb(1, 1, 1);

  for (const item of standees) {
    const page = pdfDoc.addPage([pageWidth, pageHeight]);

    // Outer standee body background + border
    page.drawRectangle({
      x: 14,
      y: 14,
      width: pageWidth - 28,
      height: pageHeight - 28,
      color: cardBg,
      borderColor: borderGray,
      borderWidth: 1.5,
    });

    // Top GPay/Paytm-style solid brand header band
    page.drawRectangle({
      x: 14,
      y: pageHeight - 108,
      width: pageWidth - 28,
      height: 94,
      color: brandDark,
    });

    // Gold/Indigo tricolor style bottom stripe on header
    page.drawRectangle({
      x: 14,
      y: pageHeight - 113,
      width: (pageWidth - 28) / 2,
      height: 5,
      color: brandAccent,
    });
    page.drawRectangle({
      x: 14 + (pageWidth - 28) / 2,
      y: pageHeight - 113,
      width: (pageWidth - 28) / 2,
      height: 5,
      color: goldAccent,
    });

    const logoH = 44;
    const logoW = Math.round(logoH * (logoImage.width / logoImage.height));
    page.drawImage(logoImage, {
      x: (pageWidth - logoW) / 2,
      y: pageHeight - 69,
      width: logoW,
      height: logoH,
    });
    drawCenteredText(
      page,
      'QR DROP  |  INSTANT PRINT SHARE',
      pageHeight - 92,
      fontBold,
      10,
      rgb(0.81, 0.84, 0.99),
      pageWidth
    );

    // Callout headline
    drawCenteredText(
      page,
      'SCAN TO SHARE FILES',
      pageHeight - 152,
      fontBold,
      17,
      brandDark,
      pageWidth
    );

    // Center QR Box container
    const qrBoxSize = 228;
    const qrBoxX = (pageWidth - qrBoxSize) / 2;
    const qrBoxY = pageHeight - 408;

    page.drawRectangle({
      x: qrBoxX,
      y: qrBoxY,
      width: qrBoxSize,
      height: qrBoxSize,
      color: white,
      borderColor: brandDark,
      borderWidth: 2,
    });

    // Four corner accents (GPay/Paytm scanner frame style)
    const cLen = 22;
    const cThick = 4;
    const corners = [
      // top-left
      { x: qrBoxX - 2, y: qrBoxY + qrBoxSize - cThick + 2, w: cLen, h: cThick, c: brandAccent },
      { x: qrBoxX - 2, y: qrBoxY + qrBoxSize - cLen + 2, w: cThick, h: cLen, c: brandAccent },
      // top-right
      { x: qrBoxX + qrBoxSize - cLen + 2, y: qrBoxY + qrBoxSize - cThick + 2, w: cLen, h: cThick, c: goldAccent },
      { x: qrBoxX + qrBoxSize - cThick + 2, y: qrBoxY + qrBoxSize - cLen + 2, w: cThick, h: cLen, c: goldAccent },
      // bottom-left
      { x: qrBoxX - 2, y: qrBoxY - 2, w: cLen, h: cThick, c: goldAccent },
      { x: qrBoxX - 2, y: qrBoxY - 2, w: cThick, h: cLen, c: goldAccent },
      // bottom-right
      { x: qrBoxX + qrBoxSize - cLen + 2, y: qrBoxY - 2, w: cLen, h: cThick, c: brandAccent },
      { x: qrBoxX + qrBoxSize - cThick + 2, y: qrBoxY - 2, w: cThick, h: cLen, c: brandAccent },
    ];
    corners.forEach(c =>
      page.drawRectangle({ x: c.x, y: c.y, width: c.w, height: c.h, color: c.c })
    );

    // High-resolution QR code image
    const qrDataUrl = await QRCode.toDataURL(item.dropUrl, {
      width: 560,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: '#0F172A', light: '#FFFFFF' },
    });
    const base64 = qrDataUrl.split(',')[1];
    const qrBytes = Uint8Array.from(atob(base64), ch => ch.charCodeAt(0));
    const qrImage = await pdfDoc.embedPng(qrBytes);
    const qrImgSize = qrBoxSize - 24;
    page.drawImage(qrImage, {
      x: qrBoxX + 12,
      y: qrBoxY + 12,
      width: qrImgSize,
      height: qrImgSize,
    });

    // Center badge inside QR code (Prinkout ink-nib mark)
    const centerBadge = 36;
    const badgeX = qrBoxX + (qrBoxSize - centerBadge) / 2;
    const badgeY = qrBoxY + (qrBoxSize - centerBadge) / 2;
    page.drawRectangle({
      x: badgeX,
      y: badgeY,
      width: centerBadge,
      height: centerBadge,
      color: brandDark,
      borderColor: white,
      borderWidth: 2.5,
    });
    const markH = 26;
    const markW = Math.round(markH * (pMarkImage.width / pMarkImage.height));
    page.drawImage(pMarkImage, {
      x: badgeX + (centerBadge - markW) / 2,
      y: badgeY + (centerBadge - markH) / 2,
      width: markW,
      height: markH,
    });

    // Shop Nameplate Box below QR (shown when assigned to a shop)
    const nameBoxW = 310;
    const nameBoxH = 54;
    const nameBoxX = (pageWidth - nameBoxW) / 2;
    const nameBoxY = qrBoxY - 72;

    if (item.shopName) {
      page.drawRectangle({
        x: nameBoxX,
        y: nameBoxY,
        width: nameBoxW,
        height: nameBoxH,
        color: white,
        borderColor: borderGray,
        borderWidth: 1.2,
      });

      drawCenteredText(
        page,
        item.shopName.toUpperCase().slice(0, 32),
        nameBoxY + 30,
        fontBold,
        13,
        brandDark,
        pageWidth
      );
      drawCenteredText(
        page,
        item.city ? `${item.city}  •  Verified Prinkout Partner` : 'Verified Prinkout Partner',
        nameBoxY + 13,
        fontRegular,
        9.5,
        mutedText,
        pageWidth
      );
    }

    // Supported formats footer label
    drawCenteredText(
      page,
      'Supports PDF, Photos & Docs',
      92,
      fontRegular,
      9.5,
      mutedText,
      pageWidth
    );

    // Unique QR ID Footer Strip
    page.drawRectangle({
      x: 14,
      y: 14,
      width: pageWidth - 28,
      height: 54,
      color: rgb(0.94, 0.95, 0.98),
      borderColor: borderGray,
      borderWidth: 1,
    });

    drawCenteredText(
      page,
      `QR ID: ${item.qrId}`,
      45,
      fontBold,
      12.5,
      brandDark,
      pageWidth
    );
    drawCenteredText(
      page,
      item.dropUrl.replace(/^https?:\/\//, ''),
      26,
      fontRegular,
      9.5,
      brandAccent,
      pageWidth
    );
  }

  return pdfDoc.save();
}

export function downloadPdfBytes(bytes: Uint8Array, fileName: string): void {
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
