import React from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import QrScannerBox from '../../components/common/QrScannerBox';

export default function ScanQR() {
  const navigate = useNavigate();

  const handleScanSuccess = (decodedText) => {
    navigate(`/volunteer/verify/${encodeURIComponent(decodedText)}`);
  };

  return (
    <div className="max-w-xl mx-auto pb-8 space-y-4">
      <PageHeader
        title="Verify Lost Person QR"
        subtitle="Scan digital or wristband QR to begin safety passphrase verification."
        backTo="/volunteer"
      />

      <QrScannerBox onScanSuccess={handleScanSuccess} buttonLabel="Verify Token" />

      <p className="text-center text-xs text-text-muted">
        Only scan tokens presented by lost persons or their guardians.
      </p>
    </div>
  );
}
