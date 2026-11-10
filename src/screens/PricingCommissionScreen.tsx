import React, { useState, useEffect } from 'react';
import {
  BadgePercent,
  Receipt,
  Layers,
  Settings as SettingsIcon,
  Save,
  CheckCircle2,
  Calculator,
  Plus,
  HelpCircle,
  TrendingUp,
  CreditCard,
  Percent,
  DollarSign,
  Info,
  Split,
  ShieldCheck,
  Zap,
  Lock,
  Unlock,
  Clock,
  ArrowRight,
  AlertCircle,
  Check,
} from 'lucide-react';
import api from '../services/api';
import { PricingConfig, SplitSettlementConfig } from '../types';

interface PricingCommissionScreenProps {
  initialSubtab?: string;
}

const defaultSplitSettlement: SplitSettlementConfig = {
  enabled: true,
  transferMode: 'hold_until_fulfillment',
  holdReleaseTrigger: 'order_completed',
  allowFallbackToStandard: true,
  autoReleaseMinutes: 1440,
  notifyMerchantOnRelease: true,
};

export const PricingCommissionScreen: React.FC<PricingCommissionScreenProps> = ({
  initialSubtab = 'rules',
}) => {
  const [activeSubtab, setActiveSubtab] = useState<'rules' | 'split' | 'fees' | 'services' | 'settings'>('rules');
  const [config, setConfig] = useState<PricingConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Calculator state
  const [calcOrderValue, setCalcOrderValue] = useState<number>(350);
  const [simSplitValue, setSimSplitValue] = useState<number>(350);

  useEffect(() => {
    if (initialSubtab === 'settings') setActiveSubtab('settings');
    else if (initialSubtab === 'fees') setActiveSubtab('fees');
    else if (initialSubtab === 'services') setActiveSubtab('services');
    else if (initialSubtab === 'split') setActiveSubtab('split');
    else setActiveSubtab('rules');
  }, [initialSubtab]);

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const res = await api.getPricingConfig();
      setConfig(res);
    } catch (err) {
      console.error('Failed to load pricing config', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSave = async () => {
    if (!config) return;
    try {
      setSaving(true);
      await api.savePricingConfig(config);
      setSuccessMessage('Pricing, commission, and Razorpay split rules successfully saved to DynamoDB.');
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err) {
      alert('Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const updateSplit = (patch: Partial<SplitSettlementConfig>) => {
    if (!config) return;
    setConfig({
      ...config,
      splitSettlement: {
        ...(config.splitSettlement || defaultSplitSettlement),
        ...patch,
      },
    });
  };

  // Calculator calculations
  const calculateCommission = (val: number) => {
    if (!config) return { rate: 10, commission: 35, merchantEarns: 315 };
    if (val < (config.waiverThreshold || 100)) {
      return { rate: 0, commission: 0, merchantEarns: val };
    }
    const rate = config.commissionRate || 10;
    const rawComm = Math.round((val * rate) / 100);
    const comm = Math.max(rawComm, config.minCommission || 20);
    return { rate, commission: comm, merchantEarns: Math.max(0, val - comm) };
  };

  const calcResult = calculateCommission(calcOrderValue);

  return (
    <div style={{ padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Toast Notification */}
      {successMessage && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 8,
            backgroundColor: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#065F46',
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} color="#059669" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#065F46', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Header & Subtabs */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #E2E8F0',
          paddingBottom: 16,
        }}
      >
        <div style={{ display: 'flex', gap: 8 }}>
          {[
            { id: 'rules', label: 'Commission Rules', icon: BadgePercent },
            { id: 'split', label: 'Razorpay Split & Settlement', icon: Split },
            { id: 'fees', label: 'Platform Fees', icon: Receipt },
            { id: 'services', label: 'Service Pricing', icon: Layers },
            { id: 'settings', label: 'Settings', icon: SettingsIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubtab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubtab(tab.id as any)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 16px',
                  borderRadius: 8,
                  backgroundColor: isActive ? '#5000F6' : '#FFFFFF',
                  color: isActive ? '#FFFFFF' : '#64748B',
                  border: isActive ? '1px solid #5000F6' : '1px solid #E2E8F0',
                  fontWeight: isActive ? 700 : 500,
                  fontSize: 13,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: isActive ? '0 2px 8px rgba(80,0,246,0.25)' : 'none',
                }}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Save Button */}
        <button
          disabled={saving || !config}
          onClick={handleSave}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 18px',
            borderRadius: 8,
            backgroundColor: '#5000F6',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: 13,
            border: 'none',
            cursor: saving ? 'not-allowed' : 'pointer',
            boxShadow: '0 2px 8px rgba(80,0,246,0.25)',
          }}
        >
          <Save size={16} />
          <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
        </button>
      </div>

      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: '#64748B' }}>
          Loading real pricing configuration from DynamoDB...
        </div>
      ) : !config ? (
        <div style={{ padding: 48, textAlign: 'center', color: '#EF4444' }}>
          Failed to load pricing configuration.
        </div>
      ) : (
        <>
          {/* ===================== TAB 1: COMMISSION RULES ===================== */}
          {activeSubtab === 'rules' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Stat Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Active Commission Rate</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#5000F6', marginTop: 6 }}>
                    {config.commissionRate}%
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>Standard cut across all print shops</div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Min Commission Floor</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', marginTop: 6 }}>
                    ₹{config.minCommission}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>Guaranteed platform fee per paid order</div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Micro-Order Waiver Threshold</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#10B981', marginTop: 6 }}>
                    &lt; ₹{config.waiverThreshold}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>0% platform cut to support tiny student prints</div>
                </div>
              </div>

              {/* Commission Rule Configuration Card */}
              <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0 }}>
                  Commission Rule Configuration
                </h3>
                <p style={{ fontSize: 12, color: '#64748B', margin: '4px 0 20px' }}>
                  Define how platform commission is automatically calculated for merchant orders.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                      Commission Type
                    </label>
                    <select
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: '1px solid #E2E8F0',
                        fontSize: 13,
                        outline: 'none',
                        backgroundColor: '#F8FAFC',
                      }}
                    >
                      <option>Percentage of Order Value</option>
                      <option>Fixed Flat Rate per Order</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                      Default Commission Rate (%)
                    </label>
                    <input
                      type="number"
                      value={config.commissionRate}
                      onChange={(e) => setConfig({ ...config, commissionRate: Number(e.target.value) })}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: '1px solid #E2E8F0',
                        fontSize: 13,
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                      Minimum Commission (₹)
                    </label>
                    <input
                      type="number"
                      value={config.minCommission}
                      onChange={(e) => setConfig({ ...config, minCommission: Number(e.target.value) })}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: '1px solid #E2E8F0',
                        fontSize: 13,
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Commission Tiers Table + Interactive Calculator Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
                {/* Tiers Table */}
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <div>
                      <h4 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: 0 }}>Commission Tiers</h4>
                      <p style={{ fontSize: 12, color: '#64748B', margin: '2px 0 0' }}>
                        Incentivize higher order volumes by adjusting tiered commission.
                      </p>
                    </div>
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #E2E8F0', color: '#64748B', fontSize: 11, textTransform: 'uppercase' }}>
                        <th style={{ padding: '8px 12px', textAlign: 'left' }}>#</th>
                        <th style={{ padding: '8px 12px', textAlign: 'left' }}>Order Value (₹)</th>
                        <th style={{ padding: '8px 12px', textAlign: 'left' }}>Rate</th>
                        <th style={{ padding: '8px 12px', textAlign: 'left' }}>Min Comm.</th>
                        <th style={{ padding: '8px 12px', textAlign: 'right' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {config.commissionTiers.map((tier) => (
                        <tr key={tier.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '10px 12px', color: '#64748B' }}>{tier.id}</td>
                          <td style={{ padding: '10px 12px', fontWeight: 600, color: '#0F172A' }}>{tier.range}</td>
                          <td style={{ padding: '10px 12px', fontWeight: 700, color: '#5000F6' }}>{tier.rate}</td>
                          <td style={{ padding: '10px 12px', color: '#475569' }}>{tier.min}</td>
                          <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                            <span
                              style={{
                                padding: '2px 8px',
                                borderRadius: 999,
                                fontSize: 11,
                                fontWeight: 700,
                                backgroundColor: '#ECFDF5',
                                color: '#059669',
                              }}
                            >
                              {tier.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Interactive Commission Simulator */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 12,
                    padding: 20,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                      <Calculator size={18} color="#5000F6" />
                      <h4 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: 0 }}>
                        Commission Calculator
                      </h4>
                    </div>
                    <p style={{ fontSize: 12, color: '#64748B', margin: '0 0 16px' }}>
                      Test live calculations for any order value.
                    </p>

                    <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
                      Sample Order Value (₹)
                    </label>
                    <input
                      type="number"
                      value={calcOrderValue}
                      onChange={(e) => setCalcOrderValue(Number(e.target.value) || 0)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: '1px solid #E2E8F0',
                        fontSize: 16,
                        fontWeight: 700,
                        color: '#0F172A',
                        marginTop: 6,
                        marginBottom: 16,
                        outline: 'none',
                      }}
                    />

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                        <span>Effective Rate:</span>
                        <span style={{ fontWeight: 700, color: '#0F172A' }}>{calcResult.rate}%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                        <span>Platform Commission:</span>
                        <span style={{ fontWeight: 700, color: '#5000F6' }}>₹{calcResult.commission}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                        <span>Merchant Net Payout:</span>
                        <span style={{ fontWeight: 700, color: '#10B981' }}>₹{calcResult.merchantEarns}</span>
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: 12,
                      borderRadius: 8,
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      marginTop: 16,
                      fontSize: 11,
                      color: '#64748B',
                      lineHeight: 1.4,
                    }}
                  >
                    Merchant settlement is executed via automated Razorpay Route split or direct UPI transfer adhering to configured platform policies.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================== TAB 2: RAZORPAY SPLIT & SETTLEMENT ===================== */}
          {activeSubtab === 'split' && (() => {
            const split = config.splitSettlement || defaultSplitSettlement;
            const simVal = simSplitValue;
            let simCommission = 0;
            let isWaiver = false;
            let isFloor = false;
            if (simVal < (config.waiverThreshold || 100)) {
              simCommission = 0;
              isWaiver = true;
            } else {
              const raw = Math.round((simVal * (config.commissionRate || 10)) / 100);
              const minF = config.minCommission || 20;
              simCommission = Math.max(raw, minF);
              if (simCommission === minF && raw < minF) isFloor = true;
              if (simCommission > simVal) simCommission = simVal;
            }
            const simMerchantAmount = Math.max(0, simVal - simCommission);

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                {/* Master Engine Switch & Status Banner */}
                <div
                  style={{
                    backgroundColor: split.enabled ? '#FAF5FF' : '#F8FAFC',
                    border: split.enabled ? '1px solid #D8B4FE' : '1px solid #E2E8F0',
                    borderRadius: 16,
                    padding: '24px 28px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 24,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                    <div
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 14,
                        backgroundColor: split.enabled ? '#5000F6' : '#94A3B8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FFFFFF',
                        boxShadow: split.enabled ? '0 4px 14px rgba(80,0,246,0.3)' : 'none',
                        flexShrink: 0,
                      }}
                    >
                      <Split size={26} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0F172A', margin: 0 }}>
                          Razorpay Route Direct Split Engine
                        </h3>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase',
                            backgroundColor: split.enabled ? '#DCFCE7' : '#F1F5F9',
                            color: split.enabled ? '#15803D' : '#64748B',
                            border: split.enabled ? '1px solid #86EFAC' : '1px solid #E2E8F0',
                          }}
                        >
                          {split.enabled ? 'Route Split Active' : 'Standard Gateway Mode'}
                        </span>
                      </div>
                      <p style={{ fontSize: 13, color: '#64748B', margin: '4px 0 0', maxWidth: 680, lineHeight: 1.5 }}>
                        Automatically partition customer payments at checkout: print shops receive their net earnings directly to their bank account, while Prinkout automatically retains platform commission.
                      </p>
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <label style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', cursor: 'pointer', flexShrink: 0 }}>
                    <input
                      type="checkbox"
                      checked={split.enabled}
                      onChange={(e) => updateSplit({ enabled: e.target.checked })}
                      style={{ position: 'absolute', width: 0, height: 0, opacity: 0 }}
                    />
                    <div
                      onClick={() => updateSplit({ enabled: !split.enabled })}
                      style={{
                        width: 56,
                        height: 30,
                        backgroundColor: split.enabled ? '#5000F6' : '#CBD5E1',
                        borderRadius: 999,
                        position: 'relative',
                        transition: 'background-color 0.2s',
                        cursor: 'pointer',
                      }}
                    >
                      <div
                        style={{
                          width: 24,
                          height: 24,
                          backgroundColor: '#FFFFFF',
                          borderRadius: '50%',
                          position: 'absolute',
                          top: 3,
                          left: split.enabled ? 29 : 3,
                          transition: 'left 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                        }}
                      />
                    </div>
                  </label>
                </div>

                {/* KPI Overview */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
                  <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '16px 20px' }}>
                    <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Active Settlement Mode</div>
                    <div style={{ fontSize: 17, fontWeight: 800, color: '#5000F6', marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                      {split.transferMode === 'hold_until_fulfillment' ? (
                        <>
                          <ShieldCheck size={18} color="#5000F6" />
                          <span>Hold in Escrow</span>
                        </>
                      ) : (
                        <>
                          <Zap size={18} color="#EAB308" />
                          <span>Instant Auto-Transfer</span>
                        </>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
                      {split.transferMode === 'hold_until_fulfillment' ? 'on_hold: 1 on order create' : 'on_hold: 0 direct capture'}
                    </div>
                  </div>

                  <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '16px 20px' }}>
                    <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Escrow Release Trigger</div>
                    <div style={{ fontSize: 17, fontWeight: 800, color: '#0F172A', marginTop: 6 }}>
                      {split.transferMode === 'hold_until_fulfillment'
                        ? split.holdReleaseTrigger === 'order_ready'
                          ? 'Ready for Pickup'
                          : 'Order Completed'
                        : 'Immediate (No Hold)'}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
                      {split.transferMode === 'hold_until_fulfillment' ? 'Automated unhold webhook' : 'Transferred on payment'}
                    </div>
                  </div>

                  <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '16px 20px' }}>
                    <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Platform Cut Retained</div>
                    <div style={{ fontSize: 17, fontWeight: 800, color: '#10B981', marginTop: 6 }}>
                      {config.commissionRate}%
                    </div>
                    <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
                      Min ₹{config.minCommission} · &lt;₹{config.waiverThreshold} 0%
                    </div>
                  </div>

                  <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '16px 20px' }}>
                    <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>KYC Fallback Safeguard</div>
                    <div style={{ fontSize: 17, fontWeight: 800, color: split.allowFallbackToStandard ? '#10B981' : '#EF4444', marginTop: 6 }}>
                      {split.allowFallbackToStandard ? 'Enabled' : 'Disabled'}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
                      Prevents checkout failure if KYC pending
                    </div>
                  </div>
                </div>

                {/* Settlement Mode Selection (Hold vs Instant Transfer) */}
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 16, padding: 24 }}>
                  <div style={{ marginBottom: 20 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0 }}>
                      Settlement Transfer Execution Mode
                    </h3>
                    <p style={{ fontSize: 12, color: '#64748B', margin: '4px 0 0' }}>
                      Choose whether student payments are transferred immediately to the merchant or held in escrow until the print order is completed.
                    </p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20 }}>
                    {/* Option 1: Hold Until Fulfillment */}
                    <div
                      onClick={() => updateSplit({ transferMode: 'hold_until_fulfillment' })}
                      style={{
                        padding: 22,
                        borderRadius: 14,
                        border: split.transferMode === 'hold_until_fulfillment' ? '2px solid #5000F6' : '1px solid #E2E8F0',
                        backgroundColor: split.transferMode === 'hold_until_fulfillment' ? '#FBF9FF' : '#FFFFFF',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                        boxShadow: split.transferMode === 'hold_until_fulfillment' ? '0 4px 16px rgba(80,0,246,0.1)' : 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div
                            style={{
                              width: 40,
                              height: 40,
                              borderRadius: 10,
                              backgroundColor: split.transferMode === 'hold_until_fulfillment' ? '#EEF2FF' : '#F1F5F9',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: split.transferMode === 'hold_until_fulfillment' ? '#5000F6' : '#64748B',
                            }}
                          >
                            <ShieldCheck size={22} />
                          </div>
                          <div>
                            <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                              Hold Until Fulfillment (Escrow)
                            </div>
                            <span style={{ fontSize: 10, fontWeight: 700, color: '#5000F6', backgroundColor: '#EEF2FF', padding: '2px 8px', borderRadius: 4 }}>
                              RECOMMENDED FOR PRINT SHOPS
                            </span>
                          </div>
                        </div>
                        <input
                          type="radio"
                          name="transferMode"
                          checked={split.transferMode === 'hold_until_fulfillment'}
                          onChange={() => updateSplit({ transferMode: 'hold_until_fulfillment' })}
                          style={{ width: 18, height: 18, accentColor: '#5000F6', cursor: 'pointer' }}
                        />
                      </div>

                      <p style={{ fontSize: 12, color: '#64748B', lineHeight: 1.6, margin: 0 }}>
                        Razorpay creates the transfer with <strong>on_hold: 1</strong>. The customer pays immediately, but merchant funds remain securely locked in escrow until print fulfillment is confirmed.
                      </p>

                      <div style={{ backgroundColor: '#F8FAFC', borderRadius: 8, padding: '10px 12px', fontSize: 11, color: '#475569', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Check size={14} color="#10B981" />
                          <span><strong>Zero Refund Risk:</strong> Instant refund protection if shop runs out of paper/toner.</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Check size={14} color="#10B981" />
                          <span><strong>Automated Unhold:</strong> Prinkout backend automatically releases transfer upon fulfillment trigger.</span>
                        </div>
                      </div>
                    </div>

                    {/* Option 2: Instant Auto-Transfer */}
                    <div
                      onClick={() => updateSplit({ transferMode: 'instant_auto_transfer' })}
                      style={{
                        padding: 22,
                        borderRadius: 14,
                        border: split.transferMode === 'instant_auto_transfer' ? '2px solid #5000F6' : '1px solid #E2E8F0',
                        backgroundColor: split.transferMode === 'instant_auto_transfer' ? '#FBF9FF' : '#FFFFFF',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                        boxShadow: split.transferMode === 'instant_auto_transfer' ? '0 4px 16px rgba(80,0,246,0.1)' : 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div
                            style={{
                              width: 40,
                              height: 40,
                              borderRadius: 10,
                              backgroundColor: split.transferMode === 'instant_auto_transfer' ? '#EEF2FF' : '#F1F5F9',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: split.transferMode === 'instant_auto_transfer' ? '#5000F6' : '#64748B',
                            }}
                          >
                            <Zap size={22} />
                          </div>
                          <div>
                            <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                              Instant Auto-Transfer
                            </div>
                            <span style={{ fontSize: 10, fontWeight: 700, color: '#D97706', backgroundColor: '#FEF3C7', padding: '2px 8px', borderRadius: 4 }}>
                              DIRECT PASS-THROUGH
                            </span>
                          </div>
                        </div>
                        <input
                          type="radio"
                          name="transferMode"
                          checked={split.transferMode === 'instant_auto_transfer'}
                          onChange={() => updateSplit({ transferMode: 'instant_auto_transfer' })}
                          style={{ width: 18, height: 18, accentColor: '#5000F6', cursor: 'pointer' }}
                        />
                      </div>

                      <p style={{ fontSize: 12, color: '#64748B', lineHeight: 1.6, margin: 0 }}>
                        Razorpay creates the transfer with <strong>on_hold: 0</strong>. The moment the student checkout payment is captured, the net merchant amount is immediately credited to the shop's linked bank account.
                      </p>

                      <div style={{ backgroundColor: '#F8FAFC', borderRadius: 8, padding: '10px 12px', fontSize: 11, color: '#475569', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Check size={14} color="#10B981" />
                          <span><strong>Fastest Merchant Liquidity:</strong> Merchant receives funds within minutes of payment.</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Check size={14} color="#10B981" />
                          <span><strong>Zero Escrow Overhead:</strong> No subsequent API calls needed to unlock funds.</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Escrow Release Trigger (Shown only when in Hold mode) */}
                {split.transferMode === 'hold_until_fulfillment' && (
                  <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 16, padding: 24 }}>
                    <div style={{ marginBottom: 18 }}>
                      <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0 }}>
                        Escrow Release Milestone Trigger
                      </h3>
                      <p style={{ fontSize: 12, color: '#64748B', margin: '4px 0 0' }}>
                        Specify the fulfillment event in the Prinkout order lifecycle that instructs the backend to unhold the funds via Razorpay Transfer API.
                      </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 12,
                          padding: 16,
                          borderRadius: 10,
                          border: split.holdReleaseTrigger === 'order_completed' ? '1px solid #5000F6' : '1px solid #E2E8F0',
                          backgroundColor: split.holdReleaseTrigger === 'order_completed' ? '#F5F3FF' : '#F8FAFC',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="radio"
                          name="holdReleaseTrigger"
                          checked={split.holdReleaseTrigger === 'order_completed'}
                          onChange={() => updateSplit({ holdReleaseTrigger: 'order_completed' })}
                          style={{ marginTop: 2, accentColor: '#5000F6' }}
                        />
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
                            When Order is Completed / Delivered (Default)
                          </div>
                          <div style={{ fontSize: 12, color: '#64748B', marginTop: 4, lineHeight: 1.4 }}>
                            Unhold occurs when the student physically picks up the printed document or courier marks completed. Provides maximum customer assurance.
                          </div>
                        </div>
                      </label>

                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 12,
                          padding: 16,
                          borderRadius: 10,
                          border: split.holdReleaseTrigger === 'order_ready' ? '1px solid #5000F6' : '1px solid #E2E8F0',
                          backgroundColor: split.holdReleaseTrigger === 'order_ready' ? '#F5F3FF' : '#F8FAFC',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="radio"
                          name="holdReleaseTrigger"
                          checked={split.holdReleaseTrigger === 'order_ready'}
                          onChange={() => updateSplit({ holdReleaseTrigger: 'order_ready' })}
                          style={{ marginTop: 2, accentColor: '#5000F6' }}
                        />
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
                            When Order is Ready for Pickup
                          </div>
                          <div style={{ fontSize: 12, color: '#64748B', marginTop: 4, lineHeight: 1.4 }}>
                            Unhold occurs as soon as the merchant clicks "Ready for Pickup" after finishing printing. Merchant is paid even if student delays pickup.
                          </div>
                        </div>
                      </label>
                    </div>

                    <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #F1F5F9', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20 }}>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                          Auto-Release Safety Timer (Minutes)
                        </label>
                        <input
                          type="number"
                          value={split.autoReleaseMinutes || 1440}
                          onChange={(e) => updateSplit({ autoReleaseMinutes: Number(e.target.value) })}
                          style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13 }}
                        />
                        <span style={{ fontSize: 11, color: '#94A3B8', marginTop: 4, display: 'block' }}>
                          If customer never picks up, escrow auto-releases to merchant after this window (1440 min = 24 hrs).
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13, fontWeight: 500, color: '#0F172A' }}>
                          <input
                            type="checkbox"
                            checked={split.notifyMerchantOnRelease !== false}
                            onChange={(e) => updateSplit({ notifyMerchantOnRelease: e.target.checked })}
                            style={{ accentColor: '#5000F6' }}
                          />
                          <span>Send Merchant push/WhatsApp notification upon escrow transfer release</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* Gateway Safeguards & Policies */}
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 16, padding: 24 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: '0 0 16px' }}>
                    Marketplace Routing Safeguards
                  </h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={split.allowFallbackToStandard !== false}
                        onChange={(e) => updateSplit({ allowFallbackToStandard: e.target.checked })}
                        style={{ marginTop: 3, accentColor: '#5000F6' }}
                      />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>
                          Allow Standard Gateway Fallback if Merchant Linked Account is Pending
                        </div>
                        <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                          Crucial safety measure. If a student chooses a shop that hasn't finished Razorpay Route KYC, the payment will still go through via Prinkout's primary gateway. Payout is logged in the Settlement Journal for UPI transfer instead of breaking student checkout.
                        </div>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Live Split & Escrow Simulator */}
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 16, padding: 24 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                    <div>
                      <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Calculator size={18} color="#5000F6" />
                        <span>Live Razorpay Split Simulator</span>
                      </h3>
                      <p style={{ fontSize: 12, color: '#64748B', margin: '4px 0 0' }}>
                        Simulate how any customer payment will be routed, partitioned, and settled under current configuration.
                      </p>
                    </div>

                    {/* Quick amount presets */}
                    <div style={{ display: 'flex', gap: 6 }}>
                      {[40, 120, 350, 750, 2500].map((amt) => (
                        <button
                          key={amt}
                          onClick={() => setSimSplitValue(amt)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            border: simSplitValue === amt ? '1px solid #5000F6' : '1px solid #E2E8F0',
                            backgroundColor: simSplitValue === amt ? '#5000F6' : '#FFFFFF',
                            color: simSplitValue === amt ? '#FFFFFF' : '#64748B',
                            cursor: 'pointer',
                          }}
                        >
                          ₹{amt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Simulator Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 24, alignItems: 'center' }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                        Simulated Order Amount (₹)
                      </label>
                      <input
                        type="number"
                        value={simSplitValue}
                        onChange={(e) => setSimSplitValue(Math.max(1, Number(e.target.value)))}
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: 8,
                          border: '1px solid #CBD5E1',
                          fontSize: 16,
                          fontWeight: 700,
                          outline: 'none',
                        }}
                      />

                      {/* Applied Rule Tags */}
                      <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {isWaiver && (
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#059669', backgroundColor: '#ECFDF5', padding: '3px 8px', borderRadius: 4 }}>
                            ✓ Micro-Order Waiver (&lt; ₹{config.waiverThreshold}) → 0% Commission
                          </span>
                        )}
                        {isFloor && (
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#D97706', backgroundColor: '#FEF3C7', padding: '3px 8px', borderRadius: 4 }}>
                            ✓ Min Floor Applied → ₹{config.minCommission} Minimum Fee
                          </span>
                        )}
                        {!isWaiver && !isFloor && (
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#5000F6', backgroundColor: '#EEF2FF', padding: '3px 8px', borderRadius: 4 }}>
                            ✓ Standard Rate Applied → {config.commissionRate}% Commission
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Visual Routing Card */}
                    <div
                      style={{
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: 12,
                        padding: 18,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', paddingBottom: 10 }}>
                        <span style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Customer Pays (Checkout):</span>
                        <span style={{ fontSize: 16, fontWeight: 800, color: '#0F172A' }}>₹{simVal}</span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#5000F6' }} />
                          <span style={{ fontSize: 13, color: '#0F172A', fontWeight: 600 }}>Prinkout Platform Commission</span>
                        </div>
                        <span style={{ fontSize: 14, fontWeight: 700, color: '#5000F6' }}>
                          ₹{simCommission} {isWaiver ? '(Waiver 0%)' : ''}
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#10B981' }} />
                          <span style={{ fontSize: 13, color: '#0F172A', fontWeight: 600 }}>Merchant Net Bank Transfer</span>
                        </div>
                        <span style={{ fontSize: 14, fontWeight: 700, color: '#10B981' }}>₹{simMerchantAmount}</span>
                      </div>

                      <div
                        style={{
                          marginTop: 6,
                          padding: '8px 12px',
                          borderRadius: 6,
                          backgroundColor: split.transferMode === 'hold_until_fulfillment' ? '#F3E8FF' : '#FEF3C7',
                          color: split.transferMode === 'hold_until_fulfillment' ? '#6B21A8' : '#92400E',
                          fontSize: 11,
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        {split.transferMode === 'hold_until_fulfillment' ? (
                          <>
                            <Lock size={14} />
                            <span>
                              Razorpay Escrow: ₹{simMerchantAmount} held on creation (on_hold: 1), unheld when status becomes {split.holdReleaseTrigger === 'order_ready' ? 'Ready for Pickup' : 'Completed'}.
                            </span>
                          </>
                        ) : (
                          <>
                            <Zap size={14} />
                            <span>
                              Instant Transfer: ₹{simMerchantAmount} transferred directly to merchant linked bank account (on_hold: 0) on capture.
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Save Bar */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                  <button
                    disabled={saving}
                    onClick={handleSave}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '10px 24px',
                      borderRadius: 8,
                      backgroundColor: '#5000F6',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: 14,
                      border: 'none',
                      cursor: saving ? 'not-allowed' : 'pointer',
                      boxShadow: '0 2px 8px rgba(80,0,246,0.25)',
                    }}
                  >
                    <Save size={16} />
                    <span>{saving ? 'Saving...' : 'Save Split & Settlement Policy'}</span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* ===================== TAB 2: PLATFORM FEES ===================== */}
          {activeSubtab === 'fees' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Stat Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Standard Platform Fee</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#5000F6', marginTop: 6 }}>
                    ₹{config.platformFeeAmount}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>Added to eligible customer orders</div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Eligible Orders Threshold</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', marginTop: 6 }}>
                    ≥ ₹{config.platformFeeMinOrder}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>Orders below this pay ₹0 fee</div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Fee Status</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#10B981', marginTop: 6 }}>
                    {config.platformFeeEnabled ? 'Active' : 'Disabled'}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>Applied transparently at checkout</div>
                </div>
              </div>

              {/* Platform Fee Configuration */}
              <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0 }}>
                      Platform Fee Configuration
                    </h3>
                    <p style={{ fontSize: 12, color: '#64748B', margin: '4px 0 0' }}>
                      Set the convenience fee charged to customers per print checkout.
                    </p>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={config.platformFeeEnabled}
                      onChange={(e) => setConfig({ ...config, platformFeeEnabled: e.target.checked })}
                    />
                    <span>Enable Platform Fee</span>
                  </label>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                      Fee Type
                    </label>
                    <select
                      value={config.platformFeeType}
                      onChange={(e) => setConfig({ ...config, platformFeeType: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13 }}
                    >
                      <option>Fixed Fee</option>
                      <option>Percentage</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                      Fee Amount (₹)
                    </label>
                    <input
                      type="number"
                      value={config.platformFeeAmount}
                      onChange={(e) => setConfig({ ...config, platformFeeAmount: Number(e.target.value) })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13 }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                      Minimum Order to Apply (₹)
                    </label>
                    <input
                      type="number"
                      value={config.platformFeeMinOrder}
                      onChange={(e) => setConfig({ ...config, platformFeeMinOrder: Number(e.target.value) })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13 }}
                    />
                  </div>
                </div>
              </div>

              {/* Rules Table & Checkout Preview */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
                {/* Rules Table */}
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 20 }}>
                  <h4 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: '0 0 12px' }}>
                    Platform Fee Rules
                  </h4>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #E2E8F0', color: '#64748B', fontSize: 11, textTransform: 'uppercase' }}>
                        <th style={{ padding: '8px 12px', textAlign: 'left' }}>#</th>
                        <th style={{ padding: '8px 12px', textAlign: 'left' }}>Condition</th>
                        <th style={{ padding: '8px 12px', textAlign: 'left' }}>Fee</th>
                        <th style={{ padding: '8px 12px', textAlign: 'left' }}>Applies To</th>
                        <th style={{ padding: '8px 12px', textAlign: 'right' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {config.platformFeeRules.map((rule) => (
                        <tr key={rule.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '10px 12px', color: '#64748B' }}>{rule.id}</td>
                          <td style={{ padding: '10px 12px', fontWeight: 600, color: '#0F172A' }}>{rule.condition}</td>
                          <td style={{ padding: '10px 12px', fontWeight: 700, color: '#5000F6' }}>{rule.fee}</td>
                          <td style={{ padding: '10px 12px', color: '#475569' }}>{rule.appliesTo}</td>
                          <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                            <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700, backgroundColor: '#ECFDF5', color: '#059669' }}>
                              {rule.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Checkout Bill Breakdown Simulation */}
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 20 }}>
                  <h4 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: '0 0 8px' }}>
                    Customer Bill Preview
                  </h4>
                  <p style={{ fontSize: 12, color: '#64748B', margin: '0 0 16px' }}>
                    Visual checkout display presented in Mobile App.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, backgroundColor: '#F8FAFC', padding: 16, borderRadius: 8, border: '1px solid #E2E8F0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                      <span>Document Prints (15 pgs)</span>
                      <span>₹120.00</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#5000F6', fontWeight: 600 }}>
                      <span>Platform Convenience Fee</span>
                      <span>+ ₹{config.platformFeeAmount}.00</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                      <span>GST (18% on platform fee)</span>
                      <span>+ ₹3.60</span>
                    </div>
                    <div style={{ height: 1, backgroundColor: '#E2E8F0', margin: '4px 0' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 15, color: '#0F172A' }}>
                      <span>Total Amount Paid</span>
                      <span>₹{(120 + config.platformFeeAmount + 3.6).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================== TAB 3: SERVICE PRICING ===================== */}
          {activeSubtab === 'services' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Stat Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Active Print Services</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', marginTop: 6 }}>5 Services</div>
                  <div style={{ fontSize: 11, color: '#10B981', marginTop: 4 }}>Standard prints active</div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Standard A4 B&W Floor</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#5000F6', marginTop: 6 }}>₹2.00 / pg</div>
                  <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>Competitive market pricing</div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Colour Print Range</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', marginTop: 6 }}>₹6 - ₹10</div>
                  <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>Per single-sided A4 sheet</div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Avg. Platform Share</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#10B981', marginTop: 6 }}>10%</div>
                  <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>Unified flat rate</div>
                </div>
              </div>

              {/* Service Categories and Rates */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 20 }}>
                {/* Left Categories List */}
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 20 }}>
                  <h4 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: '0 0 12px' }}>
                    Service Offerings
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {config.serviceCategories.map((cat) => (
                      <div
                        key={cat.id}
                        style={{
                          padding: '10px 14px',
                          borderRadius: 8,
                          backgroundColor: cat.active ? '#EEF2FF' : '#F8FAFC',
                          border: cat.active ? '1px solid #5000F6' : '1px solid #E2E8F0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13, color: cat.active ? '#5000F6' : '#64748B' }}>
                            {cat.name}
                          </div>
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>Commission: {cat.commission}</div>
                        </div>
                        <span
                          style={{
                            fontSize: 10,
                            padding: '2px 6px',
                            borderRadius: 4,
                            backgroundColor: cat.active ? '#ECFDF5' : '#F1F5F9',
                            color: cat.active ? '#059669' : '#94A3B8',
                            fontWeight: 700,
                          }}
                        >
                          {cat.active ? 'Enabled' : 'Future'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Service Pricing Table */}
                <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 20 }}>
                  <h4 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: '0 0 12px' }}>
                    Standard Document Rates & Ranges
                  </h4>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #E2E8F0', color: '#64748B', fontSize: 11, textTransform: 'uppercase' }}>
                        <th style={{ padding: '8px 12px', textAlign: 'left' }}>Service</th>
                        <th style={{ padding: '8px 12px', textAlign: 'left' }}>Unit</th>
                        <th style={{ padding: '8px 12px', textAlign: 'left' }}>Price Range</th>
                        <th style={{ padding: '8px 12px', textAlign: 'left' }}>Platform Cut</th>
                        <th style={{ padding: '8px 12px', textAlign: 'right' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {config.servicePricing.map((item, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px 12px', fontWeight: 600, color: '#0F172A' }}>{item.service}</td>
                          <td style={{ padding: '12px 12px', color: '#64748B' }}>{item.unit}</td>
                          <td style={{ padding: '12px 12px', fontWeight: 700, color: '#0F172A' }}>{item.priceRange}</td>
                          <td style={{ padding: '12px 12px', fontWeight: 700, color: '#5000F6' }}>{item.commission}</td>
                          <td style={{ padding: '12px 12px', textAlign: 'right' }}>
                            <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700, backgroundColor: '#ECFDF5', color: '#059669' }}>
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===================== TAB 4: SETTINGS ===================== */}
          {activeSubtab === 'settings' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: '0 0 4px' }}>
                  Global Pricing & Settlement Settings
                </h3>
                <p style={{ fontSize: 12, color: '#64748B', margin: '0 0 20px' }}>
                  Manage currency, rounding, merchant price overrides, and automated GST invoice rules.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                      Default Pricing Source
                    </label>
                    <select
                      value={config.globalSettings.defaultPricingSource}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          globalSettings: { ...config.globalSettings, defaultPricingSource: e.target.value },
                        })
                      }
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13 }}
                    >
                      <option>Merchant Price</option>
                      <option>Platform Global Standard</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                      Price Visibility (Customer)
                    </label>
                    <select
                      value={config.globalSettings.priceVisibility}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          globalSettings: { ...config.globalSettings, priceVisibility: e.target.value },
                        })
                      }
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13 }}
                    >
                      <option>Price Range (Min - Max)</option>
                      <option>Exact Shop Price</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                      Currency
                    </label>
                    <input
                      type="text"
                      disabled
                      value={config.globalSettings.currency}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13, backgroundColor: '#F8FAFC' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                      GST Tax Rate on Platform Fees
                    </label>
                    <input
                      type="text"
                      value={config.globalSettings.gstRate}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          globalSettings: { ...config.globalSettings, gstRate: e.target.value },
                        })
                      }
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13 }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid #F1F5F9', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                    <input
                      type="checkbox"
                      checked={config.globalSettings.allowMerchantCustomPricing}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          globalSettings: { ...config.globalSettings, allowMerchantCustomPricing: e.target.checked },
                        })
                      }
                    />
                    <span>Allow Merchants to configure custom page rates within range</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                    <input
                      type="checkbox"
                      checked={config.globalSettings.autoInvoiceGeneration}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          globalSettings: { ...config.globalSettings, autoInvoiceGeneration: e.target.checked },
                        })
                      }
                    />
                    <span>Generate automated digital GST invoice on completed print delivery</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
