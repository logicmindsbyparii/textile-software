import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Delete,
  Factory,
  HardHat,
  KeyRound,
  LogIn,
  RotateCcw,
  Shield,
} from 'lucide-react';
import { useStore } from '../store';
import Button from '../components/Button';

export default function Login() {
  const { state, login } = useStore();
  const users = state.users || [];

  const [selectedUserId, setSelectedUserId] = useState(users[0]?.id || '');
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!selectedUserId && users.length > 0) {
      setSelectedUserId(users[0].id);
    }
  }, [users, selectedUserId]);

  const activeUser = users.find((u) => u.id === selectedUserId) || users[0];

  const handleDigit = (digit) => {
    setErrorMsg('');
    setPin((prev) => (prev.length < 4 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    setErrorMsg('');
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setErrorMsg('');
    setPin('');
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    if (!selectedUserId) {
      setErrorMsg('Please tap your name card first.');
      return;
    }
    if (pin.length !== 4) {
      setErrorMsg('Please enter all 4 digits of your PIN.');
      return;
    }
    const res = login(selectedUserId, pin);
    if (!res.ok) {
      setErrorMsg(res.error);
      setPin('');
    }
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter') {
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="min-h-screen bg-bg text-text-main flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl">
        {/* Brand Header */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-card bg-primary text-surface shadow-card mb-3">
            <Factory className="w-9 h-9" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-main">
            TanaBana - Loom Factory Manager
          </h1>
          <p className="text-base font-medium text-text-muted mt-1">
            Tap your name and enter your 4-digit PIN to open
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: User Selection Cards */}
          <div className="bg-surface border border-border rounded-card shadow-card p-6 flex flex-col gap-4">
            <h2 className="text-xl font-bold text-text-main">1. Choose Your Name</h2>
            <div className="flex flex-col gap-3">
              {users.map((user) => {
                const isSelected = user.id === selectedUserId;
                const isRoleAdmin = user.role === 'admin';
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => {
                      setSelectedUserId(user.id);
                      setPin('');
                      setErrorMsg('');
                    }}
                    className={`w-full min-h-[76px] p-4 rounded-card border-2 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary-light border-primary text-text-main'
                        : 'bg-surface border-border hover:bg-bg'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-12 h-12 rounded flex items-center justify-center flex-shrink-0 text-surface ${
                          isRoleAdmin ? 'bg-primary' : 'bg-accent'
                        }`}
                      >
                        {isRoleAdmin ? <Shield className="w-6 h-6" /> : <HardHat className="w-6 h-6" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-lg font-extrabold text-text-main truncate">
                          {user.name}
                        </div>
                        <div className="text-sm font-bold text-text-muted">
                          {isRoleAdmin ? 'Admin (Owner)' : 'Supervisor'}
                        </div>
                      </div>
                    </div>
                    {isSelected && (
                      <CheckCircle2 className="w-7 h-7 text-primary flex-shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-auto pt-4 border-t border-border">
              <p className="text-sm font-semibold text-text-muted">
                Default Demo PINs: Admin = <span className="font-extrabold text-text-main">1234</span> | Supervisor ={' '}
                <span className="font-extrabold text-text-main">1111</span>
              </p>
            </div>
          </div>

          {/* Right: 4-Digit On-Screen PIN Pad */}
          <form
            onSubmit={handleSubmit}
            className="bg-surface border border-border rounded-card shadow-card p-6 flex flex-col gap-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-text-main flex items-center gap-2">
                <KeyRound className="w-6 h-6 text-primary" />
                <span>2. Enter PIN</span>
              </h2>
              {activeUser && (
                <span className="text-sm font-bold px-3 py-1 rounded bg-primary-light text-primary">
                  {activeUser.name}
                </span>
              )}
            </div>

            {/* 4-Digit Display */}
            <div className="grid grid-cols-4 gap-3 py-2">
              {[0, 1, 2, 3].map((slot) => {
                const filled = slot < pin.length;
                return (
                  <div
                    key={slot}
                    className={`h-16 rounded border-2 flex items-center justify-center text-3xl font-extrabold ${
                      filled
                        ? 'border-primary bg-primary-light text-primary'
                        : 'border-border bg-bg text-text-muted'
                    }`}
                  >
                    {filled ? '●' : ''}
                  </div>
                );
              })}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2.5"
              >
                <AlertCircle className="w-6 h-6 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Big Number Buttons */}
            <div className="grid grid-cols-3 gap-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="min-h-[52px] rounded border-2 border-border bg-bg hover:bg-primary-light hover:border-primary text-2xl font-extrabold text-text-main transition-colors cursor-pointer"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[52px] rounded border-2 border-border bg-surface hover:bg-bg text-base font-bold text-text-muted flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Clear</span>
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="min-h-[52px] rounded border-2 border-border bg-bg hover:bg-primary-light hover:border-primary text-2xl font-extrabold text-text-main transition-colors cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Backspace"
                className="min-h-[52px] rounded border-2 border-border bg-surface hover:bg-bg text-base font-bold text-danger flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Delete className="w-6 h-6" />
                <span>Back</span>
              </button>
            </div>

            <Button type="submit" icon={LogIn} fullWidth className="min-h-[46px] text-lg">
              Login Now
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
