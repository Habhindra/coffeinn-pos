import React, { useState } from 'react';
import { Lock, Delete } from 'lucide-react';

interface PinLoginProps {
  onSuccess: (user: { id: string; name: string; role: string }) => void;
}

export const PinLogin: React.FC<PinLoginProps> = ({ onSuccess }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleKeyPress = (num: string) => {
    if (pin.length < 6) {
      const newPin = pin + num;
      setPin(newPin);
      if (newPin.length === 6) {
        verifyPin(newPin);
      }
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(false);
  };

  const verifyPin = async (inputPin: string) => {
    setIsLoading(true);
    setError(false);

    try {
      const res = await fetch('/.netlify/functions/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: inputPin }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        onSuccess(data.user);
      } else {
        setError(true);
        setPin('');
      }
    } catch (err) {
      setError(true);
      setPin('');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex items-center justify-center p-4 font-sans text-stone-900">
      <div className="bg-white border border-stone-200 rounded-2xl p-7 max-w-sm w-full shadow-sm text-center">
        <h2 className="text-xl font-bold text-stone-900 tracking-tight mb-1">
          Coffeinn POS
        </h2>
        <p className="text-xs text-stone-500 mb-6">
          Masukkan PIN Shift Kasir / Owner
        </p>

        {/* PIN Dots Indicator */}
        <div className="flex justify-center gap-3 mb-7">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className={`w-3 h-3 rounded-full transition-all duration-150 ${
                i < pin.length
                  ? 'bg-stone-900 scale-110'
                  : 'bg-stone-200'
              } ${error ? 'bg-rose-600 animate-shake' : ''}`}
            />
          ))}
        </div>

        {error && (
          <p className="text-xs font-semibold text-rose-600 mb-4">
            PIN Salah! Silakan coba lagi.
          </p>
        )}

        {/* Numpad Keypad */}
        <div className="grid grid-cols-3 gap-2.5 mb-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              disabled={isLoading}
              onClick={() => handleKeyPress(num)}
              className="h-13 bg-stone-50 hover:bg-stone-100 text-stone-900 font-semibold text-lg rounded-xl border border-stone-200 active:scale-95 transition"
            >
              {num}
            </button>
          ))}
          <div />
          <button
            disabled={isLoading}
            onClick={() => handleKeyPress('0')}
            className="h-13 bg-stone-50 hover:bg-stone-100 text-stone-900 font-semibold text-lg rounded-xl border border-stone-200 active:scale-95 transition"
          >
            0
          </button>
          <button
            disabled={isLoading || pin.length === 0}
            onClick={handleDelete}
            className="h-13 bg-stone-50 hover:bg-rose-50 text-stone-500 hover:text-rose-600 font-semibold flex items-center justify-center rounded-xl border border-stone-200 active:scale-95 transition"
          >
            <Delete size={19} />
          </button>
        </div>

        {isLoading && (
          <p className="text-xs font-medium text-stone-500 mt-2">
            Memverifikasi PIN...
          </p>
        )}
      </div>
    </div>
  );
};