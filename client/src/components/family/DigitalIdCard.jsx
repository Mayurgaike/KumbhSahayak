import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck, AlertCircle, QrCode } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useTranslation } from '../../i18n/openSourceTranslator';

/**
 * Compact, card-free Digital Safety Pass badge + expandable preview trigger.
 */
export default function DigitalIdCard({ member, onViewQr }) {
  const { t } = useTranslation();
  const isIssued = member.physicalBandIssued;

  return (
    <div className="flex items-center gap-4 min-w-0">
      <button
        type="button"
        onClick={onViewQr}
        title={t('viewQrPass')}
        className="group relative bg-white p-2 rounded-xl border border-border-color shadow-xs hover:border-brand-maroon transition-all shrink-0 cursor-pointer"
      >
        <QRCodeSVG
          value={member.digitalQR || ''}
          size={68}
          level="M"
          includeMargin={false}
        />
        <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-brand-maroon text-accent-gold flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
          <QrCode className="w-3.5 h-3.5" />
        </span>
      </button>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 data-no-translate="true" className="text-lg font-serif font-bold text-brand-maroon truncate">
            {member.name}
          </h3>
          <span
            className={cn(
              'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
              isIssued
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            )}
          >
            {isIssued ? (
              <>
                <ShieldCheck className="w-3 h-3" />
                {t('physicalBandIssued')}
              </>
            ) : (
              <>
                <AlertCircle className="w-3 h-3" />
                {t('digitalTokenOnly')}
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-text-muted">
          <span>
            {t('age')}:{' '}
            <strong data-no-translate="true" className="text-text-primary tabular-nums">
              {member.age}
            </strong>
          </span>
          <span className="truncate">
            {t('memberId')}:{' '}
            <code data-no-translate="true" className="font-mono text-[11px] text-text-primary">
              #{String(member._id || '').slice(-8)}
            </code>
          </span>
        </div>
      </div>
    </div>
  );
}
