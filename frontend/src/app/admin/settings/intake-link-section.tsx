'use client';

import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Link2, Printer } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/lib/auth-store';

export function IntakeLinkSection() {
  const companyId = useAuthStore((s) => s.user?.company_id);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [intakeUrl, setIntakeUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!companyId || typeof window === 'undefined') return;
    const url = `${window.location.origin}/apply/start?company=${companyId}`;
    setIntakeUrl(url);
    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, url, {
        width: 220,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' },
      }).catch(() => {});
    }
  }, [companyId]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(intakeUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = async () => {
    const dataUrl = await QRCode.toDataURL(intakeUrl, { width: 800, margin: 2 });
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'intake-qr.png';
    a.click();
  };

  const handlePrint = async () => {
    const dataUrl = await QRCode.toDataURL(intakeUrl, { width: 800, margin: 2 });
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>Intake QR Code</title>
  <style>
    * { box-sizing: border-box; }
    body {
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; min-height: 100vh; margin: 0;
      font-family: -apple-system, sans-serif; padding: 40px;
    }
    img { width: 280px; height: 280px; display: block; }
    .url {
      margin-top: 20px; font-size: 11px; color: #555;
      word-break: break-all; max-width: 280px; text-align: center;
    }
    .label {
      margin-top: 32px; font-size: 20px; font-weight: 700; color: #111;
      text-align: center;
    }
    .sub {
      margin-top: 6px; font-size: 13px; color: #666; text-align: center;
    }
    @media print { @page { margin: 0.5in; } }
  </style>
</head>
<body>
  <p class="label">Apply to Join</p>
  <p class="sub">Scan to start your application</p>
  <img src="${dataUrl}" alt="QR Code" />
  <p class="url">${intakeUrl}</p>
</body>
</html>`);
    win.document.close();
    win.onload = () => { win.focus(); win.print(); };
  };

  if (!companyId) return null;

  return (
    <Card className="mb-8">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Link2 className="h-4 w-4" />
          Intake Link &amp; QR Code
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Share this link or scan the QR so prospects can apply directly — no staff needed.
        </p>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">

          {/* ── QR preview ── */}
          <div className="flex flex-col items-center gap-3 shrink-0">
            <canvas
              ref={canvasRef}
              className="rounded-lg border shadow-sm"
              style={{ imageRendering: 'pixelated' }}
            />
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={handleDownload}>
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Download PNG
              </Button>
              <Button size="sm" variant="outline" onClick={handlePrint}>
                <Printer className="mr-1.5 h-3.5 w-3.5" />
                Print
              </Button>
            </div>
          </div>

          {/* ── URL + actions ── */}
          <div className="flex flex-1 flex-col gap-4">
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Your intake URL</p>
              <div className="flex items-center gap-2 rounded-md border bg-muted px-3 py-2.5">
                <p className="min-w-0 flex-1 break-all font-mono text-xs leading-relaxed text-muted-foreground">
                  {intakeUrl}
                </p>
              </div>
            </div>

            <Button size="sm" className="w-fit" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="mr-2 h-3.5 w-3.5" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="mr-2 h-3.5 w-3.5" />
                  Copy link
                </>
              )}
            </Button>

            <div className="space-y-1 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Use this for:</p>
              <ul className="ml-4 list-disc space-y-0.5">
                <li>Property tour materials and flyers</li>
                <li>Open house signage and posters</li>
                <li>Social media posts and emails</li>
                <li>Listings on housing platforms</li>
              </ul>
            </div>
          </div>

        </div>
      </CardContent>
    </Card>
  );
}
