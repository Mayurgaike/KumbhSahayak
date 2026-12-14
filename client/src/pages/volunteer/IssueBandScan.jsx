import React from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import QrScannerBox from '../../components/common/QrScannerBox';

export default function IssueBandScan() {
  const navigate = useNavigate();

  const handleScanSuccess = (decodedText) => {
    navigate(`/volunteer/issue-band/confirm/${encodeURIComponent(decodedText)}`);
  };

  return (
    <div className="max-w-xl mx-auto pb-8 space-y-4">
      <PageHeader
        title="Issue Wristband"
        subtitle="Scan visitor's digital QR to begin."
        backTo="/volunteer"
      />

      <QrScannerBox onScanSuccess={handleScanSuccess} buttonLabel="Check Token" />

      <p className="text-center text-xs text-text-muted">
        Only issue physical wristbands at designated checkpoints after scanning the digital token.
      </p>
    </div>
  );
}
