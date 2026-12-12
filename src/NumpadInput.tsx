
import { useState, type CSSProperties } from 'react';
import { Delete, Check, RotateCcw } from 'lucide-react';
import './NumpadInput.css';

interface Props {
  value: string | number;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
  allowDecimal?: boolean;
  maxLength?: number;
  ariaLabel?: string;
}

export default function NumpadInput({
  value,
  onChange,
  placeholder = '0',
  className = 'form-input',
  style,
  disabled = false,
  allowDecimal = false,
  maxLength = 14,
  ariaLabel = 'Buka numpad angka',
}: Props) {
  const [open, setOpen] = useState(false);
  const current = String(value ?? '');

  const append = (key: string) => {
    let next = current;

    if (key === 'backspace') {
      next = current.slice(0, -1);
    } else if (key === 'clear') {
      next = '';
    } else if (key === '.') {
      if (!allowDecimal || current.includes('.')) return;
      next = current ? `${current}.` : '0.';
    } else {
      if (current.length >= maxLength) return;
      next = current === '0' ? key : `${current}${key}`;
    }

    onChange(next);
  };

  return (
    <>
      <input
        type="text"
        inputMode="none"
        readOnly
        autoComplete="off"
        aria-label={ariaLabel}
        className={`${className} numpad-input`}
        style={{
          ...style,
          cursor: disabled ? 'not-allowed' : 'pointer'
        }}
        value={current}
        placeholder={placeholder}
        disabled={disabled}
        onClick={() => !disabled && setOpen(true)}
        onKeyDown={e => e.preventDefault()}
      />

      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(15, 23, 42, 0.48)',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            padding: '0.75rem',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Numpad angka"
            onClick={e => e.stopPropagation()}
            style={{
              width: 'min(100%, 440px)',
              background: '#fff',
              color: '#111827',
              borderRadius: '1.25rem',
              padding: '1rem',
              boxShadow: '0 -8px 32px rgba(0,0,0,.18)',
            }}
          >
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '.75rem'
            }}>
              <strong style={{ fontSize: '.95rem' }}>
                Masukkan angka
              </strong>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Selesai"
                style={{
                  color: '#15803d',
                  fontWeight: 700,
                  display: 'flex',
                  gap: '.35rem',
                  alignItems: 'center',
                  padding: '.35rem'
                }}
              >
                <Check size={19} /> Selesai
              </button>
            </div>

            <div style={{
              background: '#f3f4f6',
              borderRadius: '.8rem',
              padding: '.8rem 1rem',
              textAlign: 'right',
              marginBottom: '.75rem',
              minHeight: '3.4rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              overflow: 'hidden'
            }}>
              <span style={{
                fontSize: '1.8rem',
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                overflowWrap: 'anywhere'
              }}>
                {current || '0'}
              </span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: '.5rem'
            }}>
              {[
                '1','2','3',
                '4','5','6',
                '7','8','9',
                ...(allowDecimal ? ['.'] : ['00']),
                '0',
                'backspace'
              ].map(key => (
                <button
                  type="button"
                  key={key}
                  onClick={() => append(key)}
                  aria-label={
                    key === 'backspace'
                      ? 'Hapus satu angka'
                      : key
                  }
                  style={{
                    minHeight: '3.35rem',
                    borderRadius: '.75rem',
                    background: key === 'backspace'
                      ? '#fee2e2'
                      : '#f3f4f6',
                    color: key === 'backspace'
                      ? '#b91c1c'
                      : '#111827',
                    fontSize: '1.35rem',
                    fontWeight: 650,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    touchAction: 'manipulation',
                  }}
                >
                  {key === 'backspace'
                    ? <Delete size={23} />
                    : key}
                </button>
              ))}
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '.5rem',
              marginTop: '.5rem'
            }}>
              <button
                type="button"
                onClick={() => append('clear')}
                style={{
                  minHeight: '2.8rem',
                  borderRadius: '.75rem',
                  background: '#fef2f2',
                  color: '#b91c1c',
                  fontWeight: 650,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '.4rem'
                }}
              >
                <RotateCcw size={17} />
                Hapus semua
              </button>

              <button
                type="button"
                onClick={() => setOpen(false)}
                style={{
                  minHeight: '2.8rem',
                  borderRadius: '.75rem',
                  background: '#16a34a',
                  color: '#fff',
                  fontWeight: 700
                }}
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
