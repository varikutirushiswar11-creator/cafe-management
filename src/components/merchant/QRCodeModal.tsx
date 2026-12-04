import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, Printer, X } from 'lucide-react';
import type { CafeTable } from '../../types/cafeverse';

interface QRCodeModalProps {
  table: CafeTable | null;
  cafeName: string;
  onClose: () => void;
}

export function QRCodeModal({ table, cafeName, onClose }: QRCodeModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const orderingUrl = table
    ? `${window.location.origin}/customer?table=${encodeURIComponent(table.tableNumber)}`
    : '';

  useEffect(() => {
    if (!table) return;
    let active = true;
    QRCode.toDataURL(orderingUrl, {
      width: 512,
      margin: 2,
      color: {
        dark: '#1F1713',
        light: '#FFFDF9',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [table, orderingUrl]);

  if (!table) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(orderingUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${table.tableNumber}-qr-code.png`;
    link.click();
  };

  const handleDownloadPrintableCard = () => {
    if (!qrDataUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Warm ivory card background
    ctx.fillStyle = '#FAF7F2';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle border
    ctx.strokeStyle = '#D8CBB8';
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

    // Header
    ctx.fillStyle = '#1F1713';
    ctx.textAlign = 'center';
    ctx.font = 'bold 48px Georgia, serif';
    ctx.fillText(cafeName, canvas.width / 2, 150);

    ctx.fillStyle = '#8C6239';
    ctx.font = '600 24px sans-serif';
    ctx.fillText('SCAN TO ORDER FROM YOUR TABLE', canvas.width / 2, 210);

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 194, 270, 512, 512);
      ctx.fillStyle = '#1F1713';
      ctx.font = 'bold 64px Georgia, serif';
      ctx.fillText(table.displayName, canvas.width / 2, 890);

      ctx.fillStyle = '#5C4D44';
      ctx.font = '26px sans-serif';
      ctx.fillText(table.zone, canvas.width / 2, 945);

      ctx.fillStyle = '#8C6239';
      ctx.font = '20px monospace';
      ctx.fillText(table.qrToken, canvas.width / 2, 1080);

      const out = document.createElement('a');
      out.href = canvas.toDataURL('image/png');
      out.download = `${table.tableNumber}-printable-card.png`;
      out.click();
    };
    img.src = qrDataUrl;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {table.displayName} QR Code
            </h3>
            <p className="text-xs text-slate-500">
              {table.zone} • {table.capacity} seats • Token: {table.qrToken}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 text-center">
          <div className="mx-auto inline-flex flex-col items-center rounded-2xl border border-[#E6DDD0] bg-[#FAF7F2] p-5">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code for ${table.displayName}`}
                className="h-52 w-52 rounded-lg"
              />
            ) : (
              <div className="flex h-52 w-52 items-center justify-center text-xs text-slate-400">
                Generating QR...
              </div>
            )}
            <p className="mt-3 font-serif text-xl font-semibold text-[#1F1713]">
              {cafeName} • {table.displayName}
            </p>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <input
              type="text"
              readOnly
              value={orderingUrl}
              className="flex-1 bg-transparent font-mono text-xs text-slate-600 focus:outline-none"
            />
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs ring-1 ring-slate-200 hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy
                </>
              )}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              onClick={handleDownloadPng}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              QR PNG
            </button>
            <button
              onClick={handleDownloadPrintableCard}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" />
              Printable Card
            </button>
          </div>

          <a
            href={orderingUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            Open Customer View for {table.tableNumber}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
