import React, { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Card, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Camera, CameraOff, Upload, QrCode, AlertTriangle, Loader2 } from 'lucide-react';

export default function QrScannerBox({ onScanSuccess, buttonLabel = 'Continue with Token' }) {
  const rawId = useId();
  const containerId = `qr-box-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);
  const handledRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [startingCamera, setStartingCamera] = useState(false);
  const [scanningFile, setScanningFile] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const [error, setError] = useState(null);

  const stopCameraSafely = async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
    } catch {
      // Ignore stop errors if camera was not running
    }
    try {
      instance.clear();
    } catch {
      // Ignore clear errors
    }
    const el = document.getElementById(containerId);
    if (el) el.innerHTML = '';
    setCameraActive(false);
  };

  useEffect(() => {
    handledRef.current = false;
    return () => {
      stopCameraSafely();
      scannerRef.current = null;
    };
  }, [containerId]);

  const handleDecoded = async (decodedText) => {
    if (!decodedText || handledRef.current) return;
    handledRef.current = true;
    await stopCameraSafely();
    onScanSuccess(decodedText.trim());
  };

  const handleStartCamera = async () => {
    if (startingCamera || cameraActive) return;
    setError(null);
    setStartingCamera(true);
    handledRef.current = false;

    try {
      await stopCameraSafely();
      const instance = new Html5Qrcode(containerId, false);
      scannerRef.current = instance;

      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 }, aspectRatio: 1.0 },
        (decodedText) => {
          handleDecoded(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        }
      );

      setCameraActive(true);
    } catch (err) {
      setError(
        err?.message ||
          'Unable to access camera. Please allow camera permission or upload a QR image below.'
      );
      await stopCameraSafely();
    } finally {
      setStartingCamera(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || scanningFile) return;

    setError(null);
    setScanningFile(true);
    handledRef.current = false;

    try {
      await stopCameraSafely();
      const instance = new Html5Qrcode(containerId, false);
      scannerRef.current = instance;

      const decodedText = await instance.scanFile(file, false);
      await handleDecoded(decodedText);
    } catch {
      setError('No valid QR code found in the selected image. Please try a clearer photo or paste the token.');
      await stopCameraSafely();
    } finally {
      setScanningFile(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualToken.trim()) return;
    setError(null);
    handleDecoded(manualToken.trim());
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 rounded-lg bg-status-sos/10 border border-status-sos/30 text-status-sos text-xs sm:text-sm flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <Card className="bg-bg-panel border-border-color shadow-sm overflow-hidden">
        <CardContent className="p-5 space-y-4">
          {/* Viewfinder Container (always keeps non-zero width for Html5Qrcode) */}
          <div className="relative rounded-xl border-2 border-dashed border-border-color bg-[#F5EDE0] overflow-hidden min-h-[260px] flex flex-col items-center justify-center">
            <div id={containerId} className="w-full" />

            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-2 bg-[#F5EDE0]">
                <div className="w-12 h-12 rounded-full bg-brand-maroon/10 text-brand-maroon flex items-center justify-center mx-auto">
                  <QrCode className="w-6 h-6" />
                </div>
                <p className="font-serif font-bold text-base text-brand-maroon">
                  {startingCamera ? 'Starting Camera...' : 'Ready to Scan QR Code'}
                </p>
                <p className="text-xs text-text-muted max-w-xs mx-auto">
                  Start your camera to scan a wristband in person, or upload a screenshot/photo of a Digital ID QR.
                </p>
              </div>
            )}
          </div>

          {/* Primary Visible Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!cameraActive ? (
              <Button
                type="button"
                onClick={handleStartCamera}
                disabled={startingCamera || scanningFile}
                className="w-full gap-2 py-5 font-bold"
              >
                {startingCamera ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Starting Camera...</>
                ) : (
                  <><Camera className="w-4 h-4" /> Start Camera Scan</>
                )}
              </Button>
            ) : (
              <Button
                type="button"
                variant="danger"
                onClick={stopCameraSafely}
                className="w-full gap-2 py-5 font-bold"
              >
                <CameraOff className="w-4 h-4" /> Stop Camera
              </Button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              disabled={scanningFile || startingCamera}
              onClick={() => fileInputRef.current?.click()}
              className="w-full gap-2 py-5 font-bold border-brand-maroon/40 text-brand-maroon hover:bg-amber-50"
            >
              {scanningFile ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Decoding Image...</>
              ) : (
                <><Upload className="w-4 h-4" /> Upload QR Image</>
              )}
            </Button>
          </div>

          {/* Manual Token Fallback */}
          <form onSubmit={handleManualSubmit} className="pt-3 border-t border-border-color space-y-2">
            <label className="block text-[11px] font-mono uppercase tracking-wider text-text-muted">
              Or Enter / Paste QR Token Manually
            </label>
            <div className="flex gap-2">
              <Input
                type="text"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="Paste QR token..."
                className="bg-white text-xs font-mono"
              />
              <Button type="submit" variant="secondary" disabled={!manualToken.trim()} className="shrink-0 text-xs">
                {buttonLabel}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
