import React, { useEffect, useState } from 'react';
import { Wifi, Radio, RefreshCw } from 'lucide-react';
import api from '../services/api';

export interface RealtimeConfigState {
  realtimePushEnabled: boolean;
  updatedAt?: string;
  updatedBy?: string;
  wsUrl?: string;
}

export const RealtimeToggleBanner: React.FC = () => {
  const [config, setConfig] = useState<RealtimeConfigState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConfig = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getRealtimeConfig();
      setConfig(data);
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Unable to load realtime status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadConfig();
  }, []);

  const enabled = config?.realtimePushEnabled ?? true;

  const handleToggle = async () => {
    if (saving || loading) return;
    const nextEnabled = !enabled;
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateRealtimeConfig(nextEnabled);
      setConfig(updated);
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Failed to update realtime sync mode');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        border: `1px solid ${enabled ? '#A7F3D0' : '#FDE68A'}`,
        borderRadius: 14,
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        boxShadow: '0 1px 4px rgba(15, 23, 42, 0.04)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: 10,
            backgroundColor: enabled ? '#ECFDF5' : '#FFFBEB',
            color: enabled ? '#059669' : '#D97706',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {enabled ? <Wifi size={20} /> : <Radio size={20} />}
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
              Merchant Real-Time Sync (Cloudflare Durable Objects WebSocket)
            </span>
            <span
              data-testid="realtime-mode-badge"
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 999,
                backgroundColor: enabled ? '#D1FAE5' : '#FEF3C7',
                color: enabled ? '#065F46' : '#92400E',
              }}
            >
              {loading ? 'CHECKING...' : enabled ? 'ON · WEBSOCKET PUSH' : 'OFF · HTTP POLLING'}
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: '#475569', lineHeight: 1.4 }}>
            {enabled
              ? 'Instant push enabled for both Normal App Orders and QR Drops across Merchant Portals (periodic 20s/25s polling disabled).'
              : 'WebSocket push paused. All Merchant Portals automatically run the legacy HTTP polling fallback (25s orders / 20s QR Drops).'}
            {config?.updatedAt ? ` · Last updated: ${new Date(config.updatedAt).toLocaleString('en-IN')}` : ''}
          </p>
          {error && (
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#DC2626', fontWeight: 600 }}>
              {error}
            </p>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <button
          type="button"
          onClick={() => void loadConfig()}
          disabled={loading || saving}
          title="Refresh realtime sync status"
          style={{
            padding: '8px 10px',
            borderRadius: 8,
            border: '1px solid #E2E8F0',
            backgroundColor: '#F8FAFC',
            color: '#475569',
            cursor: loading || saving ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <RefreshCw size={14} />
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          data-testid="realtime-toggle-btn"
          disabled={loading || saving}
          onClick={() => void handleToggle()}
          style={{
            padding: '9px 16px',
            borderRadius: 10,
            border: 'none',
            cursor: loading || saving ? 'not-allowed' : 'pointer',
            backgroundColor: enabled ? '#059669' : '#D97706',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            minWidth: 158,
            justifyContent: 'center',
            opacity: loading || saving ? 0.7 : 1,
          }}
        >
          <span>{saving ? 'Updating...' : enabled ? 'Turn OFF (Polling)' : 'Turn ON (WebSocket)'}</span>
        </button>
      </div>
    </div>
  );
};
