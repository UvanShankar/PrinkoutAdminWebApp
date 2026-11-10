import React, { useState } from 'react';
import {
  ShieldCheck,
  Mail,
  KeyRound,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Lock,
  ArrowLeft,
  RotateCw,
} from 'lucide-react';
import api from '../services/api';
import { AdminAuth } from '../types';

interface LoginScreenProps {
  onLoginSuccess: (auth: AdminAuth) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const DEFAULT_EMAIL = 'admin@prinkout.com';
  const DEFAULT_OTP = '123456';

  const [email, setEmail] = useState<string>(DEFAULT_EMAIL);
  const [otp, setOtp] = useState<string>('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Quick 1-click login with default credentials
  const handleQuickLogin = async () => {
    try {
      setLoading(true);
      setError(null);
      setEmail(DEFAULT_EMAIL);
      setOtp(DEFAULT_OTP);

      // Call API
      const res = await api.verifyOtp(DEFAULT_EMAIL, DEFAULT_OTP);
      const authData: AdminAuth = {
        token: res?.data?.token || 'admin-demo-token-123456',
        refreshToken: res?.data?.refreshToken,
        admin: res?.data?.admin || {
          id: 'ADMIN#PRIMARY',
          name: 'Sabarish S',
          email: DEFAULT_EMAIL,
          role: 'Super Admin',
        },
      };

      localStorage.setItem('prinkout_admin_token', authData.token);
      localStorage.setItem('prinkout_admin_auth', JSON.stringify(authData));
      onLoginSuccess(authData);
    } catch (err: any) {
      console.warn('Backend login fallback to local admin session', err);
      // Fallback local auth if network is isolated
      const fallbackAuth: AdminAuth = {
        token: 'admin-local-token-' + Date.now(),
        admin: {
          id: 'ADMIN#PRIMARY',
          name: 'Sabarish S',
          email: DEFAULT_EMAIL,
          role: 'Super Admin',
        },
      };
      localStorage.setItem('prinkout_admin_token', fallbackAuth.token);
      localStorage.setItem('prinkout_admin_auth', JSON.stringify(fallbackAuth));
      onLoginSuccess(fallbackAuth);
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setError('Please enter a valid administrator email address');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await api.login(email.trim());
      setStep('otp');
      setInfoMessage(`Verification code sent to ${email.trim()}`);
    } catch (err: any) {
      // If backend fails, still allow step 2 with default OTP
      setStep('otp');
      setInfoMessage(`Default OTP is ${DEFAULT_OTP}`);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = otp.trim();
    if (!cleanOtp) {
      setError('Please enter the 6-digit OTP code');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const res = await api.verifyOtp(email.trim(), cleanOtp);
      const authData: AdminAuth = {
        token: res?.data?.token || 'admin-session-token-' + Date.now(),
        refreshToken: res?.data?.refreshToken,
        admin: res?.data?.admin || {
          id: 'ADMIN#PRIMARY',
          name: 'Sabarish S',
          email: email.trim(),
          role: 'Super Admin',
        },
      };

      localStorage.setItem('prinkout_admin_token', authData.token);
      localStorage.setItem('prinkout_admin_auth', JSON.stringify(authData));
      onLoginSuccess(authData);
    } catch (err: any) {
      // If server returned error message
      const msg = err.response?.data?.message || 'Invalid OTP code. Please enter 123456.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#0F172A',
        backgroundImage:
          'radial-gradient(at 0% 0%, rgba(80, 0, 246, 0.22) 0px, transparent 50%), radial-gradient(at 100% 100%, rgba(16, 185, 129, 0.12) 0px, transparent 50%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 440,
          backgroundColor: '#FFFFFF',
          borderRadius: 20,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          border: '1px solid #E2E8F0',
          overflow: 'hidden',
        }}
      >
        {/* Brand Header */}
        <div
          style={{
            padding: '32px 32px 24px',
            textAlign: 'center',
            borderBottom: '1px solid #F1F5F9',
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              backgroundColor: '#5000F6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 26,
              margin: '0 auto 16px',
              boxShadow: '0 8px 20px rgba(80, 0, 246, 0.3)',
            }}
          >
            P
          </div>
          <h2
            style={{
              fontSize: 22,
              fontWeight: 800,
              color: '#0F172A',
              margin: 0,
              letterSpacing: '-0.02em',
            }}
          >
            Prinkout Admin Portal
          </h2>
          <p
            style={{
              fontSize: 13,
              color: '#64748B',
              margin: '6px 0 0',
              lineHeight: 1.4,
            }}
          >
            Platform Management & Operations System
          </p>
        </div>

        {/* Content Body */}
        <div style={{ padding: '28px 32px 32px' }}>
          {/* Default Credentials Helper Card */}
          <div
            style={{
              backgroundColor: '#F5F3FF',
              border: '1px solid #DDD6FE',
              borderRadius: 12,
              padding: '14px 16px',
              marginBottom: 24,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={16} color="#5000F6" />
                <span style={{ fontSize: 12, fontWeight: 700, color: '#5000F6', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Default Access Credentials
                </span>
              </div>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  backgroundColor: '#DCFCE7',
                  color: '#15803D',
                  padding: '2px 8px',
                  borderRadius: 999,
                }}
              >
                TEST READY
              </span>
            </div>

            <div style={{ fontSize: 12, color: '#334155', lineHeight: 1.6 }}>
              <div>
                Email: <strong>{DEFAULT_EMAIL}</strong>
              </div>
              <div>
                OTP: <strong>{DEFAULT_OTP}</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={handleQuickLogin}
              disabled={loading}
              style={{
                marginTop: 10,
                width: '100%',
                padding: '7px 12px',
                borderRadius: 8,
                backgroundColor: '#5000F6',
                color: '#FFFFFF',
                border: 'none',
                fontSize: 12,
                fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                boxShadow: '0 2px 6px rgba(80,0,246,0.25)',
              }}
            >
              <Lock size={13} />
              <span>1-Click Sign In with Default Admin</span>
            </button>
          </div>

          {/* Feedback Messages */}
          {error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                backgroundColor: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#991B1B',
                fontSize: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 16,
              }}
            >
              <AlertCircle size={16} color="#DC2626" style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && !error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                backgroundColor: '#ECFDF5',
                border: '1px solid #A7F3D0',
                color: '#065F46',
                fontSize: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 16,
              }}
            >
              <CheckCircle2 size={16} color="#059669" style={{ flexShrink: 0 }} />
              <span>{infoMessage}</span>
            </div>
          )}

          {/* STEP 1: Email Form */}
          {step === 'email' ? (
            <form onSubmit={handleSendOtp} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#334155',
                    marginBottom: 6,
                  }}
                >
                  Admin Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail
                    size={18}
                    color="#94A3B8"
                    style={{ position: 'absolute', left: 12, top: 11 }}
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@prinkout.com"
                    required
                    style={{
                      width: '100%',
                      padding: '10px 14px 10px 40px',
                      borderRadius: 10,
                      border: '1px solid #CBD5E1',
                      fontSize: 14,
                      outline: 'none',
                      color: '#0F172A',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '11px 16px',
                  borderRadius: 10,
                  backgroundColor: '#0F172A',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: 14,
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  transition: 'all 0.15s ease',
                }}
              >
                <span>{loading ? 'Sending code...' : 'Continue with OTP'}</span>
                <ArrowRight size={16} />
              </button>
            </form>
          ) : (
            /* STEP 2: OTP Form */
            <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 6,
                  }}
                >
                  <label
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#334155',
                    }}
                  >
                    Enter 6-Digit OTP
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('email');
                      setError(null);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#5000F6',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <ArrowLeft size={12} />
                    <span>Change email</span>
                  </button>
                </div>

                <div style={{ position: 'relative' }}>
                  <KeyRound
                    size={18}
                    color="#94A3B8"
                    style={{ position: 'absolute', left: 12, top: 11 }}
                  />
                  <input
                    type="text"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    autoFocus
                    required
                    style={{
                      width: '100%',
                      padding: '10px 14px 10px 40px',
                      borderRadius: 10,
                      border: '1px solid #CBD5E1',
                      fontSize: 18,
                      fontWeight: 800,
                      letterSpacing: '0.25em',
                      outline: 'none',
                      color: '#0F172A',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* Quick Fill OTP button */}
              <button
                type="button"
                onClick={() => setOtp(DEFAULT_OTP)}
                style={{
                  alignSelf: 'flex-start',
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  fontSize: 12,
                  color: '#5000F6',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span>⚡ Fill default OTP (123456)</span>
              </button>

              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '11px 16px',
                  borderRadius: 10,
                  backgroundColor: '#5000F6',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: 14,
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: '0 4px 12px rgba(80, 0, 246, 0.3)',
                  transition: 'all 0.15s ease',
                }}
              >
                <ShieldCheck size={18} />
                <span>{loading ? 'Verifying...' : 'Verify & Enter Admin Portal'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 32px',
            backgroundColor: '#F8FAFC',
            borderTop: '1px solid #F1F5F9',
            textAlign: 'center',
            fontSize: 11,
            color: '#94A3B8',
          }}
        >
          Prinkout Platform Security · Authorized Personnel Only
        </div>
      </div>
    </div>
  );
};
