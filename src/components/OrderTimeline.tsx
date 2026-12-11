import { CheckCircle2, Circle, XCircle } from 'lucide-react';
import { ORDER_STATUS_LABELS, ORDER_TIMELINE_STEPS } from '../i18n.ts';
import type { Language, OrderStatus, OrderStatusEvent } from '../types.ts';

interface OrderTimelineProps {
  currentStatus: OrderStatus;
  history: OrderStatusEvent[];
  lang: Language;
}

export function OrderTimeline({ currentStatus, history, lang }: OrderTimelineProps) {
  if (currentStatus === 'cancelled') {
    return (
      <div className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] p-4 flex items-center gap-3 text-sm text-[#9F1239]">
        <XCircle className="w-5 h-5 shrink-0" />
        <div>
          <div className="font-semibold">{ORDER_STATUS_LABELS.cancelled[lang]}</div>
          {history.length > 0 && (
            <div className="text-xs opacity-85">{history[history.length - 1].note}</div>
          )}
        </div>
      </div>
    );
  }

  const currentIdx = ORDER_TIMELINE_STEPS.indexOf(currentStatus);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {ORDER_TIMELINE_STEPS.map((step, idx) => {
          const completed = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          return (
            <div
              key={step}
              className={`rounded-lg p-3 border text-xs transition-colors ${
                isCurrent
                  ? 'border-[#0284C7] bg-[#F0F9FF] text-[#041B2D]'
                  : completed
                    ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#115E59]'
                    : 'border-[#E6F0F6] bg-[#FAFDFE] text-[#7A96AA]'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                {completed ? (
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      isCurrent ? 'text-[#0284C7]' : 'text-[#0D9488]'
                    }`}
                  />
                ) : (
                  <Circle className="w-4 h-4 shrink-0 text-[#CBDCE7]" />
                )}
                <span className="font-mono text-[10px]">0{idx + 1}</span>
              </div>
              <div className="font-semibold leading-snug">
                {ORDER_STATUS_LABELS[step][lang]}
              </div>
            </div>
          );
        })}
      </div>

      {history.length > 0 && (
        <div className="text-xs text-[#547287] space-y-1 pt-2 border-t border-[#EDF4F8]">
          {history.map((ev, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4">
              <span>
                <strong className="text-[#041B2D]">
                  {ORDER_STATUS_LABELS[ev.status]?.[lang] || ev.status}:
                </strong>{' '}
                {ev.note}
              </span>
              <span className="font-mono text-[11px] shrink-0 tabular-nums">
                {new Date(ev.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
