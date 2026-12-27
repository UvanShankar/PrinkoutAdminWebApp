import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  Plus,
  Download,
  RefreshCw,
  Store,
  FileText,
  CheckCircle2,
  Clock,
  Ban,
  Check,
  Search,
  Printer,
} from 'lucide-react';
import api from '../services/api';
import { downloadPdfBytes, generateQrStandeePdfBytes } from '../utils/qrStandeePdf';
import { RealtimeToggleBanner } from '../components/RealtimeToggleBanner';
import prinkoutLogoWhite from '../assets/prinkout-logo-white.png';

interface QrLinkRow {
  qrId: string;
  dropUrl: string;
  status: 'unassigned' | 'assigned' | 'disabled';
  batchLabel?: string;
  shopId?: string;
  shopName?: string;
  ownerName?: string;
  phone?: string;
  city?: string;
  createdAt: string;
  assignedAt?: string;
  metrics: {
    dropsReceived: number;
    filesReceived: number;
    dropsCompleted: number;
    filesCompleted: number;
    activePendingDrops24h: number;
    lastDropAt?: string;
  };
}

interface QrOverviewSummary {
  totalQrs: number;
  assignedQrs: number;
  unassignedQrs: number;
  disabledQrs: number;
  totalFilesReceived: number;
  totalFilesCompleted: number;
  totalDropsReceived: number;
  activePendingDrops24h: number;
}

export const QrDropScreen: React.FC = () => {
  const [summary, setSummary] = useState<QrOverviewSummary | null>(null);
  const [qrLinks, setQrLinks] = useState<QrLinkRow[]>([]);
  const [merchants, setMerchants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'assigned' | 'unassigned' | 'disabled'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Generation Form
  const [count, setCount] = useState<number>(5);
  const [batchLabel, setBatchLabel] = useState<string>('');
  const [preassignShopId, setPreassignShopId] = useState<string>('');
  const [selectedQrIds, setSelectedQrIds] = useState<Record<string, boolean>>({});
  const [togglingQrIds, setTogglingQrIds] = useState<Record<string, boolean>>({});
  const [previewQr, setPreviewQr] = useState<{ row: QrLinkRow; dataUrl: string } | null>(null);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchOverview = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [overviewRes, merchantsRes] = await Promise.all([
        api.getQrDropOverview(),
        api.getMerchantsAnalytics().catch(() => ({ merchantsList: [] })),
      ]);
      setSummary(overviewRes.summary);
      setQrLinks(overviewRes.qrLinks || []);
      const list = Array.isArray((merchantsRes as any)?.merchantsList)
        ? (merchantsRes as any).merchantsList
        : [];
      setMerchants(list.filter((m: any) => m.isVerified || m.status === 'verified' || m.verificationStatus === 'approved'));
    } catch (err: any) {
      setBannerMsg({
        type: 'error',
        text: err?.response?.data?.error || err?.message || 'Failed to load QR Drop inventory',
      });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    void fetchOverview();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setBannerMsg(null);
    try {
      const res = await api.generateQrDropCodes({
        count: preassignShopId ? 1 : count,
        batchLabel: batchLabel.trim() || undefined,
        shopId: preassignShopId || undefined,
      });
      const generated: QrLinkRow[] = res?.qrs || [];
      setBannerMsg({
        type: 'success',
        text: `Generated ${generated.length} unique QR standee code(s): ${generated.map(q => q.qrId).join(', ')}`,
      });
      setBatchLabel('');
      setPreassignShopId('');
      await fetchOverview();

      // Auto-select newly generated batch for immediate standee printing
      const nextSelected: Record<string, boolean> = {};
      generated.forEach(q => {
        nextSelected[q.qrId] = true;
      });
      setSelectedQrIds(nextSelected);
    } catch (err: any) {
      setBannerMsg({
        type: 'error',
        text: err?.response?.data?.error || err?.message || 'Could not generate QR codes',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadStandees = async (items: QrLinkRow[], fileName: string) => {
    if (items.length === 0) return;
    setExportingPdf(true);
    try {
      const bytes = await generateQrStandeePdfBytes(
        items.map(q => ({
          qrId: q.qrId,
          dropUrl: q.dropUrl,
          shopName: q.shopName,
          city: q.city,
          batchLabel: q.batchLabel,
        }))
      );
      downloadPdfBytes(bytes, fileName);
    } catch (err: any) {
      setBannerMsg({
        type: 'error',
        text: err?.message || 'Failed to generate printable QR Standee PDF',
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleToggleDisabled = async (row: QrLinkRow) => {
    if (togglingQrIds[row.qrId]) return;
    const targetDisabled = row.status !== 'disabled';
    setTogglingQrIds(prev => ({ ...prev, [row.qrId]: true }));
    try {
      const res = await api.toggleQrDropStatus(row.qrId, targetDisabled);
      const nextStatus: QrLinkRow['status'] =
        res?.qr?.status || (targetDisabled ? 'disabled' : row.shopId ? 'assigned' : 'unassigned');

      setQrLinks(prev =>
        prev.map(item => (item.qrId === row.qrId ? { ...item, status: nextStatus } : item))
      );
      setSummary(prev => {
        if (!prev) return prev;
        const next = { ...prev };
        const adjust = (st: QrLinkRow['status'], delta: number) => {
          if (st === 'assigned') next.assignedQrs = Math.max(0, next.assignedQrs + delta);
          else if (st === 'unassigned') next.unassignedQrs = Math.max(0, next.unassignedQrs + delta);
          else if (st === 'disabled') next.disabledQrs = Math.max(0, next.disabledQrs + delta);
        };
        adjust(row.status, -1);
        adjust(nextStatus, 1);
        return next;
      });
    } catch (err: any) {
      setBannerMsg({
        type: 'error',
        text: err?.response?.data?.error || 'Could not update QR status',
      });
    } finally {
      setTogglingQrIds(prev => {
        const next = { ...prev };
        delete next[row.qrId];
        return next;
      });
    }
  };

  const openStandeePreview = async (row: QrLinkRow) => {
    const dataUrl = await QRCode.toDataURL(row.dropUrl, {
      width: 360,
      margin: 1,
      errorCorrectionLevel: 'H',
    });
    setPreviewQr({ row, dataUrl });
  };

  const filteredLinks = qrLinks.filter(row => {
    if (statusFilter !== 'all' && row.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const qNoDash = q.replace(/-/g, '');
      return (
        row.qrId.toLowerCase().includes(q) ||
        row.qrId.replace(/-/g, '').toLowerCase().includes(qNoDash) ||
        (row.shopName || '').toLowerCase().includes(q) ||
        (row.phone || '').toLowerCase().includes(q) ||
        (row.batchLabel || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const selectedRows = qrLinks.filter(r => selectedQrIds[r.qrId]);

  const kpiCards = [
    {
      label: 'Total QRs Generated',
      value: summary?.totalQrs ?? 0,
      sub: `${summary?.assignedQrs ?? 0} attached • ${summary?.unassignedQrs ?? 0} ready-made`,
      icon: QrCode,
      color: '#4F46E5',
      bg: '#EEF2FF',
    },
    {
      label: 'Attached Print Shops',
      value: summary?.assignedQrs ?? 0,
      sub: 'Live on counters',
      icon: Store,
      color: '#059669',
      bg: '#ECFDF5',
    },
    {
      label: 'Total Files Dropped',
      value: summary?.totalFilesReceived ?? 0,
      sub: `${summary?.totalDropsReceived ?? 0} walk-in submissions`,
      icon: FileText,
      color: '#0284C7',
      bg: '#F0F9FF',
    },
    {
      label: 'Files Printed (Completed)',
      value: summary?.totalFilesCompleted ?? 0,
      sub: `${summary?.activePendingDrops24h ?? 0} drops pending in 24h window`,
      icon: CheckCircle2,
      color: '#D97706',
      bg: '#FFFBEB',
    },
  ];

  return (
    <div style={{ padding: '24px 32px 48px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <RealtimeToggleBanner />

      {bannerMsg && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 12,
            backgroundColor: bannerMsg.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            border: `1px solid ${bannerMsg.type === 'success' ? '#A7F3D0' : '#FECACA'}`,
            color: bannerMsg.type === 'success' ? '#065F46' : '#991B1B',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{bannerMsg.text}</span>
          <button
            onClick={() => setBannerMsg(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, color: 'inherit' }}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 16 }}>
        {kpiCards.map(card => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: 14,
                padding: '18px 20px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: '#64748B' }}>{card.label}</span>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    backgroundColor: card.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={17} color={card.color} />
                </div>
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', lineHeight: 1.1 }}>{card.value}</div>
              <div style={{ fontSize: 12, color: '#64748B', marginTop: 6 }}>{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Generate Unique Standee QRs */}
      <form
        onSubmit={handleGenerate}
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 16,
          padding: '20px 22px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
              Generate Unique Prinkout Drop Standees
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#64748B' }}>
              Generate unassigned pre-printed QR batches (for onboarding packs) or bind directly to a verified merchant, then download GPay/Paytm-style counter standee PDFs.
            </p>
          </div>
          {selectedRows.length > 0 && (
            <button
              type="button"
              disabled={exportingPdf}
              onClick={() => handleDownloadStandees(selectedRows, `prinkout-qr-standees-${selectedRows.length}.pdf`)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 16px',
                borderRadius: 10,
                border: 'none',
                backgroundColor: '#0F172A',
                color: '#FFFFFF',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Printer size={15} />
              <span>
                {exportingPdf ? 'Building PDF...' : `Download ${selectedRows.length} Selected Standee PDF`}
              </span>
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr 1fr auto', gap: 12, alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
              Quantity
            </label>
            <input
              type="number"
              min={1}
              max={50}
              disabled={Boolean(preassignShopId)}
              value={preassignShopId ? 1 : count}
              onChange={e => setCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid #CBD5E1',
                fontSize: 13.5,
                fontWeight: 600,
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
              Batch Label (Optional)
            </label>
            <input
              type="text"
              value={batchLabel}
              onChange={e => setBatchLabel(e.target.value)}
              placeholder="e.g. Chennai-Standees-Dec"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid #CBD5E1',
                fontSize: 13.5,
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
              Pre-assign to Verified Shop (Optional)
            </label>
            <select
              value={preassignShopId}
              onChange={e => setPreassignShopId(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid #CBD5E1',
                fontSize: 13.5,
                backgroundColor: '#FFFFFF',
              }}
            >
              <option value="">Ready-made Unassigned Standee(s)</option>
              {merchants.map(m => (
                <option key={m.shopId} value={m.shopId}>
                  {m.shopName || m.name} ({m.mobile || m.phone || m.shopId.slice(0, 8)})
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={generating}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '11px 18px',
              borderRadius: 10,
              border: 'none',
              backgroundColor: '#5000F6',
              color: '#FFFFFF',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: generating ? 'wait' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <Plus size={16} />
            <span>{generating ? 'Generating...' : 'Generate Unique QR'}</span>
          </button>
        </div>
      </form>

      {/* Inventory & Merchant Metrics Table */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 16,
          padding: '20px 22px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', gap: 8 }}>
            {(['all', 'assigned', 'unassigned', 'disabled'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 20,
                  border: '1px solid #E2E8F0',
                  backgroundColor: statusFilter === tab ? '#0F172A' : '#F8FAFC',
                  color: statusFilter === tab ? '#FFFFFF' : '#475569',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {tab === 'assigned' ? 'Attached Merchants' : tab === 'unassigned' ? 'Ready-Made Blank' : tab}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                borderRadius: 10,
                border: '1px solid #E2E8F0',
                backgroundColor: '#F8FAFC',
                width: 260,
              }}
            >
              <Search size={14} color="#64748B" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search QR ID, shop, phone..."
                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: 13 }}
              />
            </div>

            <button
              type="button"
              onClick={() => fetchOverview()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 12px',
                borderRadius: 10,
                border: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #E2E8F0', color: '#64748B', textAlign: 'left' }}>
                <th style={{ padding: '10px 8px', width: 32 }}>
                  <input
                    type="checkbox"
                    checked={filteredLinks.length > 0 && filteredLinks.every(r => selectedQrIds[r.qrId])}
                    onChange={e => {
                      const next: Record<string, boolean> = { ...selectedQrIds };
                      filteredLinks.forEach(r => {
                        next[r.qrId] = e.target.checked;
                      });
                      setSelectedQrIds(next);
                    }}
                  />
                </th>
                <th style={{ padding: '10px 12px' }}>QR ID & Drop Link</th>
                <th style={{ padding: '10px 12px' }}>Status</th>
                <th style={{ padding: '10px 12px' }}>Linked Merchant</th>
                <th style={{ padding: '10px 12px' }}>Files Received</th>
                <th style={{ padding: '10px 12px' }}>Files Printed</th>
                <th style={{ padding: '10px 12px' }}>24h Pending</th>
                <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ padding: 36, textAlign: 'center', color: '#64748B' }}>
                    Loading QR Drop registry & merchant metrics...
                  </td>
                </tr>
              ) : filteredLinks.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: 36, textAlign: 'center', color: '#64748B' }}>
                    No QR codes found. Generate unique QR standees above to get started.
                  </td>
                </tr>
              ) : (
                filteredLinks.map(row => (
                  <tr key={row.qrId} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '12px 8px' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(selectedQrIds[row.qrId])}
                        onChange={e =>
                          setSelectedQrIds(prev => ({ ...prev, [row.qrId]: e.target.checked }))
                        }
                      />
                    </td>
                    <td style={{ padding: '12px' }}>
                      <button
                        type="button"
                        onClick={() => openStandeePreview(row)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          fontWeight: 700,
                          fontSize: 13.5,
                          color: '#4F46E5',
                          cursor: 'pointer',
                          fontFamily: 'monospace',
                        }}
                      >
                        {row.qrId}
                      </button>
                      <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>{row.dropUrl}</div>
                      {row.batchLabel && (
                        <span
                          style={{
                            display: 'inline-block',
                            marginTop: 4,
                            fontSize: 10.5,
                            padding: '1px 6px',
                            borderRadius: 6,
                            backgroundColor: '#F1F5F9',
                            color: '#475569',
                          }}
                        >
                          {row.batchLabel}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '4px 10px',
                          borderRadius: 20,
                          fontSize: 11.5,
                          fontWeight: 700,
                          backgroundColor:
                            row.status === 'assigned'
                              ? '#DCFCE7'
                              : row.status === 'unassigned'
                              ? '#EEF2FF'
                              : '#FEE2E2',
                          color:
                            row.status === 'assigned'
                              ? '#166534'
                              : row.status === 'unassigned'
                              ? '#4338CA'
                              : '#991B1B',
                        }}
                      >
                        {row.status === 'assigned' ? (
                          <>
                            <Check size={12} /> Attached
                          </>
                        ) : row.status === 'unassigned' ? (
                          <>
                            <Clock size={12} /> Unassigned
                          </>
                        ) : (
                          <>
                            <Ban size={12} /> Disabled
                          </>
                        )}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      {row.shopId ? (
                        <div>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{row.shopName || 'Partner Shop'}</div>
                          <div style={{ fontSize: 11.5, color: '#64748B' }}>
                            {row.phone || row.shopId.slice(0, 12)} {row.city ? `• ${row.city}` : ''}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: '#94A3B8', fontSize: 12 }}>Ready-made standee (awaiting shop attach)</span>
                      )}
                    </td>
                    <td style={{ padding: '12px', fontWeight: 700, color: '#0F172A' }}>
                      {row.metrics.filesReceived}
                      <span style={{ fontWeight: 400, color: '#64748B', fontSize: 11.5, marginLeft: 4 }}>
                        ({row.metrics.dropsReceived} drops)
                      </span>
                    </td>
                    <td style={{ padding: '12px', fontWeight: 700, color: '#059669' }}>
                      {row.metrics.filesCompleted}
                    </td>
                    <td style={{ padding: '12px', fontWeight: 700, color: row.metrics.activePendingDrops24h > 0 ? '#D97706' : '#64748B' }}>
                      {row.metrics.activePendingDrops24h}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => openStandeePreview(row)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: 8,
                            border: '1px solid #CBD5E1',
                            backgroundColor: '#FFFFFF',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadStandees([row], `prinkout-standee-${row.qrId}.pdf`)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '6px 10px',
                            borderRadius: 8,
                            border: 'none',
                            backgroundColor: '#0F172A',
                            color: '#FFFFFF',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <Download size={13} />
                          <span>Standee PDF</span>
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(togglingQrIds[row.qrId])}
                          onClick={() => handleToggleDisabled(row)}
                          style={{
                            padding: '6px 10px',
                            minWidth: 68,
                            borderRadius: 8,
                            border: '1px solid #E2E8F0',
                            backgroundColor: '#F8FAFC',
                            color: row.status === 'disabled' ? '#059669' : '#B91C1C',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: togglingQrIds[row.qrId] ? 'wait' : 'pointer',
                            opacity: togglingQrIds[row.qrId] ? 0.65 : 1,
                          }}
                        >
                          {togglingQrIds[row.qrId]
                            ? 'Saving...'
                            : row.status === 'disabled'
                            ? 'Enable'
                            : 'Disable'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* GPay / Paytm Style Live Standee Preview Modal */}
      {previewQr && (
        <div
          onClick={() => setPreviewQr(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 20,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              width: 340,
              backgroundColor: '#FAF9F5',
              borderRadius: 20,
              overflow: 'hidden',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
              border: '2px solid #0F172A',
              textAlign: 'center',
            }}
          >
            <div style={{ backgroundColor: '#0F172A', padding: '16px 20px 14px', color: '#FFFFFF' }}>
              <img
                src={prinkoutLogoWhite}
                alt="Prinkout"
                style={{ height: 34, width: 'auto', display: 'block', margin: '0 auto 6px' }}
              />
              <div style={{ fontSize: 11, fontWeight: 700, color: '#C7D2FE', letterSpacing: '0.08em' }}>
                QR DROP  •  INSTANT PRINT SHARE
              </div>
            </div>
            <div style={{ display: 'flex', height: 4 }}>
              <div style={{ flex: 1, backgroundColor: '#4F46E5' }} />
              <div style={{ flex: 1, backgroundColor: '#F59E0B' }} />
            </div>

            <div style={{ padding: '18px 22px' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#0F172A', marginBottom: 14 }}>
                SCAN TO SHARE FILES
              </div>

              <div
                style={{
                  display: 'inline-block',
                  padding: 12,
                  backgroundColor: '#FFFFFF',
                  borderRadius: 14,
                  border: '2px solid #0F172A',
                }}
              >
                <img src={previewQr.dataUrl} alt={previewQr.row.qrId} style={{ width: 190, height: 190, display: 'block' }} />
              </div>

              {previewQr.row.shopName && (
                <div
                  style={{
                    marginTop: 14,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#0F172A' }}>
                    {previewQr.row.shopName}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                    {`${previewQr.row.city ? `${previewQr.row.city} • ` : ''}Verified Prinkout Partner`}
                  </div>
                </div>
              )}

              <div style={{ fontSize: 12, fontWeight: 700, fontFamily: 'monospace', marginTop: 12, color: '#0F172A' }}>
                QR ID: {previewQr.row.qrId}
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <button
                  type="button"
                  onClick={() => handleDownloadStandees([previewQr.row], `prinkout-standee-${previewQr.row.qrId}.pdf`)}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: 'none',
                    backgroundColor: '#5000F6',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  Download Printable PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewQr(null)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFFFFF',
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
