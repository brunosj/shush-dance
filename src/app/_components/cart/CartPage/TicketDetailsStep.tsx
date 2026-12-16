'use client';

import React from 'react';

import { useCheckout } from '@/app/_providers/CheckoutProvider';
import { getCartLineBuyerQuestions } from '@/utilities/buyerQuestions';

interface TicketDetailsStepProps {
  cartDetails: Record<string, any>;
  onSubmit: () => void;
  isProcessing: boolean;
}

const TicketDetailsStep: React.FC<TicketDetailsStepProps> = ({
  cartDetails,
  onSubmit,
  isProcessing,
}) => {
  const {
    ticketBuyerAnswers,
    updateTicketBuyerAnswer,
    buyerQuestionDefsByLine,
  } = useCheckout();

  const getAnswerValue = (
    lineId: string,
    unitIndex: number,
    key: string,
  ): string => {
    const set = ticketBuyerAnswers[lineId]?.[unitIndex] || [];
    return set.find((e) => e.key === key)?.value || '';
  };

  const lines = Object.entries(cartDetails || {}).filter(([lineId, item]) => {
    const metadata = item?.product_data?.metadata || {};
    return (
      getCartLineBuyerQuestions(metadata, lineId, buyerQuestionDefsByLine)
        .length > 0
    );
  });

  return (
    <div className="commerce-panel space-y-8">
      <div>
        <h3 className="font-semibold mb-2">Ticket details</h3>
        <p className="commerce-muted">
          Please answer for each ticket. Required fields are marked with *.
        </p>
      </div>

      {lines.map(([lineId, item]) => {
        const metadata = item?.product_data?.metadata || {};
        const questions = getCartLineBuyerQuestions(
          metadata,
          lineId,
          buyerQuestionDefsByLine,
        );
        const tierLabel = item?.name || 'Ticket';
        const parent = item?.parentItem ? ` — ${item.parentItem}` : '';
        const qty = item?.quantity || 1;

        return (
          <div key={lineId} className="border border-black p-4">
            <h4 className="mb-4 font-medium">
              {tierLabel}
              {parent}
            </h4>

            <div className="space-y-6">
              {Array.from({ length: qty }, (_, unitIndex) => (
                <div
                  key={`${lineId}-${unitIndex}`}
                  className="border-t border-brand-gray pt-4 first:border-0 first:pt-0"
                >
                  <p className="catalog-meta mb-3">
                    Ticket {unitIndex + 1} of {qty}
                  </p>
                  <div className="space-y-4">
                    {questions.map((q) => (
                      <div key={q.key}>
                        <label className="commerce-label">
                          {q.label}
                          {q.required !== false ? ' *' : ''}
                        </label>
                        {q.helpText ? (
                          <p className="catalog-meta mb-1 normal-case">
                            {q.helpText}
                          </p>
                        ) : null}
                        {q.type === 'select' ? (
                          <select
                            className="commerce-field"
                            required={q.required !== false}
                            value={getAnswerValue(lineId, unitIndex, q.key)}
                            onChange={(e) =>
                              updateTicketBuyerAnswer(
                                lineId,
                                unitIndex,
                                q.key,
                                q.label,
                                e.target.value,
                              )
                            }
                            disabled={isProcessing}
                          >
                            <option value="">Select…</option>
                            {(q.options || []).map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.value}
                              </option>
                            ))}
                          </select>
                        ) : q.type === 'textarea' ? (
                          <textarea
                            className="commerce-field min-h-[80px]"
                            required={q.required !== false}
                            value={getAnswerValue(lineId, unitIndex, q.key)}
                            onChange={(e) =>
                              updateTicketBuyerAnswer(
                                lineId,
                                unitIndex,
                                q.key,
                                q.label,
                                e.target.value,
                              )
                            }
                            disabled={isProcessing}
                          />
                        ) : (
                          <input
                            type="text"
                            className="commerce-field"
                            required={q.required !== false}
                            value={getAnswerValue(lineId, unitIndex, q.key)}
                            onChange={(e) =>
                              updateTicketBuyerAnswer(
                                lineId,
                                unitIndex,
                                q.key,
                                q.label,
                                e.target.value,
                              )
                            }
                            disabled={isProcessing}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      <button
        type="button"
        onClick={onSubmit}
        disabled={isProcessing}
        className="commerce-btn-primary"
      >
        {isProcessing ? 'Processing…' : 'Continue to payment'}
      </button>
    </div>
  );
};

export default TicketDetailsStep;
