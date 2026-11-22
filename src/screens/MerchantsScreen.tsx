import React, { useState, useEffect } from 'react';
import {
  Store,
  CheckCircle,
  Clock,
  Ban,
  Search,
  Download,
  Phone,
  MapPin,
  Calendar,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Building,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  Send,
  AlertTriangle,
  Eye,
  Tag,
  Check,
  AlertCircle,
  X,
  CreditCard,
  Layers,
} from 'lucide-react';
import api from '../services/api';
import { MerchantsAnalytics, MerchantItem } from '../types';
import { Drawer } from '../components/Drawer';

export const MerchantsScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<MerchantsAnalytics | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified' | 'pending' | 'resubmitted' | 'inactive'>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [selectedMerchant, setSelectedMerchant] = useState<MerchantItem | null>(null);
  const [drawerTab, setDrawerTab] = useState<'details' | 'documents' | 'services' | 'comments'>('details');
  const [newCommentText, setNewCommentText] = useState('');
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<{ url: string; name: string; type?: string } | null>(null);

  const resolveDocUrl = (url?: string) => {
    if (!url) return '';
    if (url.includes('.s3.') && url.includes('amazonaws.com')) {
      return `http://localhost:5000/api/v1/files/document-preview?url=${encodeURIComponent(url)}`;
    }
    return url;
  };
  const [isUpdating, setIsUpdating] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await api.getMerchantsAnalytics();
      setData(res);
    } catch (err) {
      console.error('Failed to load merchants analytics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSelectMerchant = async (shop: MerchantItem) => {
    setSelectedMerchant(shop);
    // If merchant is pending verification or resubmitted, open documents tab by default for quicker review
    setDrawerTab((shop.status === 'Pending' || shop.status === 'Resubmitted' || shop.isResubmitted) ? 'documents' : 'details');
    try {
      const fresh = await api.getMerchantDetails(shop.shopId);
      if (fresh) {
        setSelectedMerchant((prev) => (prev?.shopId === shop.shopId ? { ...prev, ...fresh } : prev));
      }
    } catch (e) {
      // keep shop from list
    }
  };

  const handleUpdateStatus = async (shopId: string, newStatus: string) => {
    try {
      setIsUpdating(true);
      await api.updateMerchantStatus(shopId, newStatus);
      setActionMessage(`Shop status successfully updated to ${newStatus}.`);
      await fetchData();
      if (selectedMerchant && selectedMerchant.shopId === shopId) {
        setSelectedMerchant((prev) =>
          prev
            ? {
                ...prev,
                status: newStatus === 'approved' ? 'Verified' : 'Inactive',
                verificationStatus: newStatus,
                isVerified: newStatus === 'approved',
              }
            : null
        );
      }
    } catch (err) {
      alert('Failed to update shop status');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSendComment = async (statusChange?: string) => {
    if (!selectedMerchant || !newCommentText.trim()) return;
    try {
      setIsSendingComment(true);
      const res = await api.addMerchantComment(
        selectedMerchant.shopId,
        newCommentText.trim(),
        statusChange
      );
      setNewCommentText('');
      setActionMessage('Comment successfully sent to merchant.');
      if (res?.comments) {
        setSelectedMerchant((prev) =>
          prev
            ? {
                ...prev,
                adminComments: res.comments,
                status:
                  statusChange === 'approved'
                    ? 'Verified'
                    : statusChange === 'action_required'
                    ? 'Action Required'
                    : prev.status,
                verificationStatus: statusChange || prev.verificationStatus,
              }
            : null
        );
      }
      await fetchData();
    } catch (err) {
      alert('Failed to send comment to merchant');
    } finally {
      setIsSendingComment(false);
    }
  };

  const merchants = data?.topMerchants || [];
  const filteredMerchants = merchants.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.ownerName.toLowerCase().includes(search.toLowerCase()) ||
      m.mobile.includes(search);
    const matchesLoc = locationFilter === 'all' || m.location.toLowerCase().includes(locationFilter.toLowerCase());

    if (!matchesLoc || !matchesSearch) return false;
    if (statusFilter === 'verified') return m.status === 'Verified';
    if (statusFilter === 'pending') return m.status === 'Pending' || m.status === 'Resubmitted' || m.isResubmitted;
    if (statusFilter === 'resubmitted') return m.status === 'Resubmitted' || m.isResubmitted;
    if (statusFilter === 'inactive') return m.status === 'Inactive' || m.status === 'Action Required';
    return true;
  });

  const totalMerchants = data?.totalMerchants || merchants.length;
  const verifiedCount = data?.activeMerchants ?? data?.merchantStatus?.active ?? merchants.filter((m) => m.status === 'Verified').length;
  const resubmittedCount = data?.merchantStatus?.resubmitted ?? merchants.filter((m) => m.status === 'Resubmitted' || m.isResubmitted).length;
  const pendingCount = data?.merchantStatus?.onboarding ?? merchants.filter((m) => m.status === 'Pending' || m.status === 'Resubmitted' || m.isResubmitted).length;
  const inactiveCount = data?.merchantStatus?.inactive ?? merchants.filter((m) => m.status === 'Inactive').length;

  return (
    <div style={{ padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Toast Alert */}
      {actionMessage && (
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
            <span>{actionMessage}</span>
          </div>
          <button
            onClick={() => setActionMessage(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#065F46', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        {/* Card 1 */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Total Merchants</span>
            <Store size={16} color="#64748B" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
            {loading ? '...' : totalMerchants.toLocaleString()}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#10B981',
                backgroundColor: '#ECFDF5',
                padding: '2px 6px',
                borderRadius: 4,
              }}
            >
              ↑ +8.5%
            </span>
            <span style={{ fontSize: 11, color: '#94A3B8' }}>vs last month</span>
          </div>
        </div>

        {/* Card 2 */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Verified</span>
            <CheckCircle size={16} color="#10B981" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
            {loading ? '...' : verifiedCount}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              ({totalMerchants > 0 ? Math.round((verifiedCount / totalMerchants) * 100) : 0}%)
            </span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#10B981',
                backgroundColor: '#ECFDF5',
                padding: '2px 6px',
                borderRadius: 4,
              }}
            >
              Active on Map
            </span>
          </div>
        </div>

        {/* Card 3 */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Pending Review</span>
            <Clock size={16} color="#F59E0B" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
              {loading ? '...' : pendingCount}
            </div>
            {resubmittedCount > 0 && (
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: '#4F46E5',
                  backgroundColor: '#EEF2FF',
                  border: '1px solid #C7D2FE',
                  padding: '2px 8px',
                  borderRadius: 999,
                }}
              >
                {resubmittedCount} Resubmitted
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: resubmittedCount > 0 ? '#4F46E5' : '#D97706',
                backgroundColor: resubmittedCount > 0 ? '#EEF2FF' : '#FEF3C7',
                padding: '2px 6px',
                borderRadius: 4,
              }}
            >
              {resubmittedCount > 0 ? `${resubmittedCount} awaiting re-verification` : 'Needs KYC approval'}
            </span>
          </div>
        </div>

        {/* Card 4 */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Inactive / Blocked</span>
            <Ban size={16} color="#EF4444" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
            {loading ? '...' : inactiveCount}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: '#64748B' }}>
              {inactiveCount === 0 ? 'No suspended shops' : 'Action required'}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        {/* Status Tabs */}
        <div
          style={{
            display: 'flex',
            backgroundColor: '#F1F5F9',
            padding: 3,
            borderRadius: 8,
            gap: 4,
          }}
        >
          {[
            { id: 'all', label: `All Merchants (${totalMerchants})` },
            { id: 'verified', label: `Verified (${verifiedCount})` },
            { id: 'pending', label: `Pending (${pendingCount})` },
            { id: 'resubmitted', label: `Resubmitted (${resubmittedCount})` },
            { id: 'inactive', label: `Inactive (${inactiveCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id as any)}
              style={{
                padding: '6px 14px',
                borderRadius: 6,
                border: 'none',
                backgroundColor: statusFilter === tab.id ? '#FFFFFF' : 'transparent',
                color: statusFilter === tab.id ? '#0F172A' : '#64748B',
                fontWeight: statusFilter === tab.id ? 700 : 500,
                fontSize: 12,
                cursor: 'pointer',
                boxShadow: statusFilter === tab.id ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search + Location Filter + Export */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Location Select */}
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              border: '1px solid #E2E8F0',
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="all">All Locations</option>
            <option value="tirupur">Tirupur</option>
            <option value="coimbatore">Coimbatore</option>
          </select>

          {/* Search */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: 8,
              padding: '6px 12px',
              width: 260,
            }}
          >
            <Search size={14} color="#94A3B8" />
            <input
              type="text"
              placeholder="Search shop, owner, mobile..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                fontSize: 12,
                color: '#0F172A',
                width: '100%',
                background: 'transparent',
              }}
            />
          </div>

          {/* Refresh */}
          <button
            onClick={fetchData}
            title="Refresh Data"
            style={{
              padding: '6px 10px',
              borderRadius: 8,
              border: '1px solid #E2E8F0',
              backgroundColor: '#FFFFFF',
              color: '#64748B',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <RefreshCw size={14} />
          </button>

          {/* Export CSV */}
          <button
            onClick={() => {
              const headers = 'Shop Name,Owner,Mobile,Location,Orders,GMV,Commission,Status\n';
              const rows = filteredMerchants
                .map((m) => `"${m.name}","${m.ownerName}","${m.mobile}","${m.location}",${m.orders},${m.orderValue},${m.commission},"${m.status}"`)
                .join('\n');
              const blob = new Blob([headers + rows], { type: 'text/csv' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `merchants_export_${new Date().toISOString().slice(0, 10)}.csv`;
              a.click();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 14px',
              borderRadius: 8,
              border: '1px solid #E2E8F0',
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              fontWeight: 600,
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Merchants Table */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
          border: '1px solid #E2E8F0',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
          <thead>
            <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#64748B', fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              <th style={{ padding: '12px 20px' }}>Merchant / Shop</th>
              <th style={{ padding: '12px 16px' }}>Location</th>
              <th style={{ padding: '12px 16px', textAlign: 'center' }}>Orders</th>
              <th style={{ padding: '12px 16px' }}>Order Value (GMV)</th>
              <th style={{ padding: '12px 16px' }}>Commission (10%)</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 20px', textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ padding: 48, textAlign: 'center', color: '#64748B' }}>
                  Loading real print shops from DynamoDB...
                </td>
              </tr>
            ) : filteredMerchants.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: 48, textAlign: 'center', color: '#94A3B8' }}>
                  No print shops found matching the criteria.
                </td>
              </tr>
            ) : (
              filteredMerchants.map((shop) => {
                const initials = shop.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <tr
                    key={shop.shopId}
                    onClick={() => handleSelectMerchant(shop)}
                    style={{
                      borderBottom: '1px solid #F1F5F9',
                      cursor: 'pointer',
                      transition: 'background-color 0.1s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: 8,
                            backgroundColor: '#F5F3FF',
                            color: '#5000F6',
                            fontWeight: 700,
                            fontSize: 12,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {initials}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: '#0F172A' }}>{shop.name}</div>
                          <div style={{ fontSize: 11, color: '#64748B' }}>
                            {shop.ownerName} • {shop.mobile}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#475569' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#5000F6' }} />
                        <span>{shop.location}</span>
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'center', fontWeight: 600, color: '#0F172A' }}>
                      {shop.orders}
                    </td>
                    <td style={{ padding: '14px 16px', fontWeight: 700, color: '#0F172A' }}>
                      ₹{shop.orderValue.toLocaleString()}
                    </td>
                    <td style={{ padding: '14px 16px', fontWeight: 700, color: '#5000F6' }}>
                      ₹{shop.commission.toLocaleString()}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      {shop.status === 'Verified' ? (
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            backgroundColor: '#ECFDF5',
                            color: '#059669',
                          }}
                        >
                          Verified
                        </span>
                      ) : (shop.status === 'Resubmitted' || shop.isResubmitted) ? (
                        <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 2 }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '2.5px 8px',
                              borderRadius: 999,
                              fontSize: 11,
                              fontWeight: 700,
                              backgroundColor: '#EEF2FF',
                              color: '#4F46E5',
                              border: '1px solid #C7D2FE',
                              width: 'fit-content',
                            }}
                          >
                            <RefreshCw size={10} />
                            <span>Resubmitted</span>
                          </span>
                          <span style={{ fontSize: 10, color: '#D97706', fontWeight: 600, paddingLeft: 4 }}>
                            Pending Review
                          </span>
                        </div>
                      ) : shop.status === 'Pending' ? (
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            backgroundColor: '#FEF3C7',
                            color: '#D97706',
                          }}
                        >
                          Pending
                        </span>
                      ) : shop.status === 'Action Required' ? (
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            backgroundColor: '#EFF6FF',
                            color: '#2563EB',
                          }}
                        >
                          Action Required
                        </span>
                      ) : (
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            backgroundColor: '#F1F5F9',
                            color: '#64748B',
                          }}
                        >
                          {shop.status}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectMerchant(shop);
                        }}
                        style={{
                          padding: '5px 12px',
                          borderRadius: 6,
                          border: '1px solid #E2E8F0',
                          backgroundColor: '#FFFFFF',
                          color: '#5000F6',
                          fontWeight: 600,
                          fontSize: 12,
                          cursor: 'pointer',
                        }}
                      >
                        Review & Manage
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Merchant Detail & Verification Review Drawer */}
      <Drawer
        isOpen={!!selectedMerchant}
        onClose={() => setSelectedMerchant(null)}
        title={selectedMerchant?.name || 'Shop Details'}
        subtitle={`ID: ${selectedMerchant?.shopId} • Mobile: ${selectedMerchant?.mobile}`}
        width={680}
      >
        {selectedMerchant && (() => {
          const parseArray = (val: any) => {
            if (Array.isArray(val)) return val;
            if (typeof val === 'string') {
              try {
                const parsed = JSON.parse(val);
                if (Array.isArray(parsed)) return parsed;
              } catch {}
            }
            return [];
          };
          const docsList = parseArray(selectedMerchant.documents);
          const photosList = parseArray(selectedMerchant.photos);
          const commentsList = parseArray(selectedMerchant.adminComments);
          const servicesList = Array.isArray(selectedMerchant.services) && selectedMerchant.services.length > 0
            ? selectedMerchant.services
            : (Array.isArray(selectedMerchant.servicesOffered) && selectedMerchant.servicesOffered.length > 0
            ? selectedMerchant.servicesOffered
            : ['Standard Prints']);
          const workingDaysList = Array.isArray(selectedMerchant.workingDays) && selectedMerchant.workingDays.length > 0
            ? selectedMerchant.workingDays
            : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

          return (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 0 }}>
              {/* Top Merchant Summary Banner */}
              <div
                style={{
                  padding: '16px 20px',
                  backgroundColor: '#F8FAFC',
                  borderBottom: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 12,
                      backgroundColor: '#5000F6',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: 16,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {selectedMerchant.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
                      {selectedMerchant.name}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748B', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <Building size={12} />
                      <span>{selectedMerchant.ownerName}</span>
                      <span>•</span>
                      <Phone size={12} />
                      <span>{selectedMerchant.mobile}</span>
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  {selectedMerchant.status === 'Verified' ? (
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 700,
                        backgroundColor: '#ECFDF5',
                        color: '#059669',
                      }}
                    >
                      Verified
                    </span>
                  ) : (selectedMerchant.status === 'Resubmitted' || selectedMerchant.isResubmitted) ? (
                    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '4px 10px',
                          borderRadius: 999,
                          fontSize: 11.5,
                          fontWeight: 700,
                          backgroundColor: '#EEF2FF',
                          color: '#4F46E5',
                          border: '1px solid #C7D2FE',
                        }}
                      >
                        <RefreshCw size={11} />
                        <span>Resubmitted</span>
                      </span>
                      <span style={{ fontSize: 11, color: '#D97706', fontWeight: 600 }}>
                        Pending Review
                      </span>
                    </div>
                  ) : selectedMerchant.status === 'Pending' ? (
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 700,
                        backgroundColor: '#FEF3C7',
                        color: '#D97706',
                      }}
                    >
                      Pending
                    </span>
                  ) : selectedMerchant.status === 'Action Required' ? (
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 700,
                        backgroundColor: '#EFF6FF',
                        color: '#2563EB',
                      }}
                    >
                      Action Required
                    </span>
                  ) : (
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 700,
                        backgroundColor: '#F1F5F9',
                        color: '#64748B',
                      }}
                    >
                      {selectedMerchant.status}
                    </span>
                  )}
                  <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 3 }}>
                    Joined: {selectedMerchant.joinedOn}
                  </div>
                </div>
              </div>

              {/* 4 Navigation Tabs */}
              <div
                style={{
                  display: 'flex',
                  borderBottom: '1px solid #E2E8F0',
                  backgroundColor: '#FFFFFF',
                  padding: '0 16px',
                }}
              >
                {[
                  { id: 'details', label: 'Shop & Business' },
                  { id: 'documents', label: `Documents & Photos (${docsList.length + photosList.length})` },
                  { id: 'services', label: 'Services & Pricing' },
                  { id: 'comments', label: `Doubts & Comments (${commentsList.length})` },
                ].map((tab) => {
                  const isActive = drawerTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDrawerTab(tab.id as any)}
                      style={{
                        padding: '12px 14px',
                        fontSize: 12.5,
                        fontWeight: isActive ? 700 : 500,
                        color: isActive ? '#5000F6' : '#64748B',
                        border: 'none',
                        borderBottom: isActive ? '2px solid #5000F6' : '2px solid transparent',
                        backgroundColor: 'transparent',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab Contents (Scrollable Area) */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* TAB 1: SHOP & BUSINESS DETAILS */}
                {drawerTab === 'details' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Basic Info Card */}
                    <div style={{ padding: 16, backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Store size={15} color="#5000F6" />
                        <span>Basic Store Information</span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 12.5 }}>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>Shop Name:</span>
                          <span style={{ fontWeight: 600, color: '#0F172A' }}>{selectedMerchant.name}</span>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>Owner Name:</span>
                          <span style={{ fontWeight: 600, color: '#0F172A' }}>{selectedMerchant.ownerName}</span>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>Contact Mobile:</span>
                          <span style={{ fontWeight: 600, color: '#0F172A' }}>{selectedMerchant.mobile}</span>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>Email Address:</span>
                          <span style={{ fontWeight: 600, color: '#0F172A' }}>{selectedMerchant.email || 'Not provided'}</span>
                        </div>
                        <div style={{ gridColumn: 'span 2' }}>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>Description:</span>
                          <span style={{ color: '#334155' }}>{selectedMerchant.description || 'No description provided by merchant.'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Location Card */}
                    <div style={{ padding: 16, backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <MapPin size={15} color="#10B981" />
                        <span>Address & Location</span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 12.5 }}>
                        <div style={{ gridColumn: 'span 2' }}>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>Full Address:</span>
                          <span style={{ fontWeight: 600, color: '#0F172A' }}>{selectedMerchant.address || selectedMerchant.location}</span>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>Area / Locality:</span>
                          <span style={{ fontWeight: 600, color: '#0F172A' }}>{selectedMerchant.area || '-'}</span>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>City:</span>
                          <span style={{ fontWeight: 600, color: '#0F172A' }}>{selectedMerchant.city || '-'}</span>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>6-digit Pincode:</span>
                          <span style={{ fontWeight: 700, color: '#0F172A', fontFamily: 'monospace' }}>
                            {selectedMerchant.pincode || '-'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Business, Tax & Banking Card */}
                    <div style={{ padding: 16, backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <CreditCard size={15} color="#F59E0B" />
                        <span>Business, Tax & Payout Details</span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 12.5 }}>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>Business Type:</span>
                          <span style={{ fontWeight: 600, color: '#0F172A' }}>{selectedMerchant.businessType || 'Print Shop (Retail)'}</span>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>GST Number:</span>
                          <span style={{ fontWeight: 600, color: '#0F172A', fontFamily: 'monospace' }}>
                            {selectedMerchant.gstNumber || 'Exempt / Not Provided'}
                          </span>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>Shop License No:</span>
                          <span style={{ fontWeight: 600, color: '#0F172A' }}>{selectedMerchant.shopLicenseNo || 'Not provided'}</span>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>UPI ID for Payouts:</span>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: 6,
                              backgroundColor: '#EFF6FF',
                              color: '#1D4ED8',
                              fontWeight: 700,
                              fontFamily: 'monospace',
                            }}
                          >
                            {selectedMerchant.upiId || 'Not provided'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Operating Hours Card */}
                    <div style={{ padding: 16, backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Clock size={15} color="#059669" />
                        <span>Operating Hours & Working Days</span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 12.5, marginBottom: 12 }}>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>Opening Time:</span>
                          <span style={{ fontWeight: 700, color: '#0F172A' }}>{selectedMerchant.openingTime || '09:00'}</span>
                        </div>
                        <div>
                          <span style={{ color: '#64748B', display: 'block', marginBottom: 2 }}>Closing Time:</span>
                          <span style={{ fontWeight: 700, color: '#0F172A' }}>{selectedMerchant.closingTime || '21:00'}</span>
                        </div>
                      </div>
                      <div>
                        <span style={{ color: '#64748B', display: 'block', marginBottom: 6, fontSize: 12 }}>Working Days:</span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                            const isWorking = workingDaysList.includes(day);
                            return (
                              <span
                                key={day}
                                style={{
                                  fontSize: 11,
                                  fontWeight: 600,
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                  backgroundColor: isWorking ? '#ECFDF5' : '#F1F5F9',
                                  color: isWorking ? '#059669' : '#94A3B8',
                                  border: `1px solid ${isWorking ? '#A7F3D0' : '#E2E8F0'}`,
                                }}
                              >
                                {isWorking ? '✓ ' : ''}{day}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: VERIFICATION DOCUMENTS & PHOTOS */}
                {drawerTab === 'documents' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                    {/* KYC Checklist Status Banner */}
                    <div
                      style={{
                        padding: '14px 16px',
                        borderRadius: 10,
                        backgroundColor: docsList.length > 0 || photosList.length > 0 ? '#ECFDF5' : '#FEF3C7',
                        border: `1px solid ${docsList.length > 0 || photosList.length > 0 ? '#A7F3D0' : '#FDE68A'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {docsList.length > 0 || photosList.length > 0 ? (
                          <ShieldCheck size={20} color="#059669" />
                        ) : (
                          <AlertTriangle size={20} color="#D97706" />
                        )}
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: docsList.length > 0 || photosList.length > 0 ? '#065F46' : '#92400E' }}>
                            {docsList.length > 0 || photosList.length > 0
                              ? `Verification Assets Attached (${docsList.length} docs, ${photosList.length} photos)`
                              : 'No Verification Assets Uploaded Yet'}
                          </div>
                          <div style={{ fontSize: 11.5, color: docsList.length > 0 || photosList.length > 0 ? '#047857' : '#B45309' }}>
                            {docsList.length > 0 || photosList.length > 0
                              ? 'Carefully preview each uploaded document and photo before approving the merchant.'
                              : 'Merchant has not uploaded KYC proof. If in doubt, add a comment in the Doubts & Comments tab.'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Uploaded Documents List */}
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <FileText size={15} color="#5000F6" />
                        <span>Uploaded Business & KYC Documents ({docsList.length})</span>
                      </div>

                      {docsList.length === 0 ? (
                        <div
                          style={{
                            padding: '24px 20px',
                            textAlign: 'center',
                            backgroundColor: '#F8FAFC',
                            borderRadius: 10,
                            border: '1px dashed #CBD5E1',
                            color: '#64748B',
                            fontSize: 12.5,
                          }}
                        >
                          No business verification documents uploaded.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {docsList.map((doc: any, idx: number) => {
                            const name = doc.name || `Document_${idx + 1}`;
                            const type = doc.type || 'Business Verification Document';
                            const url = doc.url || '';
                            const isImg = url.startsWith('data:image') || url.includes('.jpg') || url.includes('.png') || url.includes('.jpeg');

                            return (
                              <div
                                key={doc.id || idx}
                                style={{
                                  padding: '12px 16px',
                                  backgroundColor: '#FFFFFF',
                                  border: '1px solid #E2E8F0',
                                  borderRadius: 10,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 12,
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                                  <div
                                    style={{
                                      width: 38,
                                      height: 38,
                                      borderRadius: 8,
                                      backgroundColor: isImg ? '#EFF6FF' : '#FEF2F2',
                                      color: isImg ? '#2563EB' : '#DC2626',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0,
                                    }}
                                  >
                                    {isImg ? <ImageIcon size={18} /> : <FileText size={18} />}
                                  </div>
                                  <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                      {name}
                                    </div>
                                    <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                                      <span style={{ padding: '1px 6px', backgroundColor: '#F1F5F9', borderRadius: 4, fontWeight: 600 }}>{type}</span>
                                      {doc.uploadedAt && <span>Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}</span>}
                                    </div>
                                  </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  {url && (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewMedia({ url: resolveDocUrl(url), name, type })}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 5,
                                        padding: '6px 12px',
                                        borderRadius: 6,
                                        backgroundColor: '#5000F6',
                                        color: '#FFFFFF',
                                        border: 'none',
                                        fontSize: 12,
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      <Eye size={13} />
                                      <span>Preview</span>
                                    </button>
                                  )}
                                  {url && (
                                    <a
                                      href={resolveDocUrl(url)}
                                      target="_blank"
                                      rel="noreferrer"
                                      style={{
                                        padding: '6px 10px',
                                        borderRadius: 6,
                                        border: '1px solid #E2E8F0',
                                        backgroundColor: '#FFFFFF',
                                        color: '#475569',
                                        fontSize: 12,
                                        textDecoration: 'none',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                      }}
                                    >
                                      <ExternalLink size={13} />
                                    </a>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Storefront & Workshop Photos */}
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <ImageIcon size={15} color="#059669" />
                        <span>Storefront & Machine Photos ({photosList.length})</span>
                      </div>

                      {photosList.length === 0 ? (
                        <div
                          style={{
                            padding: '24px 20px',
                            textAlign: 'center',
                            backgroundColor: '#F8FAFC',
                            borderRadius: 10,
                            border: '1px dashed #CBD5E1',
                            color: '#64748B',
                            fontSize: 12.5,
                          }}
                        >
                          No storefront photos uploaded yet.
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                          {photosList.map((photo: any, idx: number) => {
                            const url = typeof photo === 'string' ? photo : photo.url;
                            const name = (typeof photo === 'object' && photo.name) ? photo.name : `Shop Photo ${idx + 1}`;
                            return (
                              <div
                                key={idx}
                                onClick={() => setPreviewMedia({ url: resolveDocUrl(url), name, type: 'Storefront Photo' })}
                                style={{
                                  backgroundColor: '#FFFFFF',
                                  border: '1px solid #E2E8F0',
                                  borderRadius: 10,
                                  overflow: 'hidden',
                                  cursor: 'pointer',
                                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.transform = 'translateY(-2px)';
                                  e.currentTarget.style.boxShadow = '0 6px 14px rgba(0,0,0,0.08)';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform = 'none';
                                  e.currentTarget.style.boxShadow = 'none';
                                }}
                              >
                                <div style={{ height: 130, backgroundColor: '#0F172A', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <img
                                    src={resolveDocUrl(url)}
                                    alt={name}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    onError={(e) => {
                                      (e.currentTarget as any).src = 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=400&q=80';
                                    }}
                                  />
                                </div>
                                <div style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, color: '#334155' }}>
                                  <span style={{ fontWeight: 600 }}>{name}</span>
                                  <span style={{ color: '#5000F6', fontWeight: 700, fontSize: 11 }}>Click to view</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 3: SERVICES & PRICING RATES */}
                {drawerTab === 'services' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Services Selected */}
                    <div style={{ padding: 16, backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Layers size={15} color="#5000F6" />
                        <span>Services Offered by Merchant</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {servicesList.map((svc: string, i: number) => (
                          <span
                            key={i}
                            style={{
                              padding: '5px 12px',
                              borderRadius: 20,
                              backgroundColor: '#F5F3FF',
                              color: '#5000F6',
                              fontSize: 12,
                              fontWeight: 600,
                              border: '1px solid #DDD6FE',
                            }}
                          >
                            ✓ {svc}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Quick Standard Print Rates (All from merchant configuration) */}
                    {(() => {
                      const pricingList = parseArray(selectedMerchant.pricingCombinations);
                      const a4Bw = selectedMerchant.bwPrice ?? pricingList.find((p: any) => p.paperSize === 'A4' && (p.printMode?.toLowerCase().includes('white') || p.printMode?.toLowerCase().includes('b&w')))?.pricePerUnit ?? 3;
                      const a4Col = selectedMerchant.colorPrice ?? pricingList.find((p: any) => p.paperSize === 'A4' && p.printMode?.toLowerCase() === 'color')?.pricePerUnit ?? 8;
                      const a3Bw = pricingList.find((p: any) => p.paperSize === 'A3' && (p.printMode?.toLowerCase().includes('white') || p.printMode?.toLowerCase().includes('b&w')))?.pricePerUnit ?? 6;
                      const a3Col = pricingList.find((p: any) => p.paperSize === 'A3' && p.printMode?.toLowerCase() === 'color')?.pricePerUnit ?? 15;
                      const a0Bw = pricingList.find((p: any) => p.paperSize === 'A0' && (p.printMode?.toLowerCase().includes('white') || p.printMode?.toLowerCase().includes('b&w')))?.pricePerUnit ?? 40;
                      const a0Col = pricingList.find((p: any) => p.paperSize === 'A0' && p.printMode?.toLowerCase() === 'color')?.pricePerUnit ?? 80;

                      return (
                        <div style={{ padding: 16, backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Tag size={15} color="#10B981" />
                            <span>Standard Document Print Rates (Configured by Merchant)</span>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                            <div style={{ padding: '10px 12px', backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0', textAlign: 'center' }}>
                              <div style={{ fontSize: 11, color: '#64748B' }}>A4 B&W</div>
                              <div style={{ fontSize: 16, fontWeight: 800, color: '#0F172A', marginTop: 2 }}>
                                ₹{Number(a4Bw).toFixed(2)}
                              </div>
                            </div>
                            <div style={{ padding: '10px 12px', backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0', textAlign: 'center' }}>
                              <div style={{ fontSize: 11, color: '#64748B' }}>A4 Color</div>
                              <div style={{ fontSize: 16, fontWeight: 800, color: '#5000F6', marginTop: 2 }}>
                                ₹{Number(a4Col).toFixed(2)}
                              </div>
                            </div>
                            <div style={{ padding: '10px 12px', backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0', textAlign: 'center' }}>
                              <div style={{ fontSize: 11, color: '#64748B' }}>A3 B&W</div>
                              <div style={{ fontSize: 16, fontWeight: 800, color: '#0F172A', marginTop: 2 }}>
                                ₹{Number(a3Bw).toFixed(2)}
                              </div>
                            </div>
                            <div style={{ padding: '10px 12px', backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0', textAlign: 'center' }}>
                              <div style={{ fontSize: 11, color: '#64748B' }}>A3 Color</div>
                              <div style={{ fontSize: 16, fontWeight: 800, color: '#5000F6', marginTop: 2 }}>
                                ₹{Number(a3Col).toFixed(2)}
                              </div>
                            </div>
                            <div style={{ padding: '10px 12px', backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0', textAlign: 'center' }}>
                              <div style={{ fontSize: 11, color: '#64748B' }}>A0 B&W</div>
                              <div style={{ fontSize: 16, fontWeight: 800, color: '#0F172A', marginTop: 2 }}>
                                ₹{Number(a0Bw).toFixed(2)}
                              </div>
                            </div>
                            <div style={{ padding: '10px 12px', backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0', textAlign: 'center' }}>
                              <div style={{ fontSize: 11, color: '#64748B' }}>A0 Color</div>
                              <div style={{ fontSize: 16, fontWeight: 800, color: '#5000F6', marginTop: 2 }}>
                                ₹{Number(a0Col).toFixed(2)}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Paper Rates & Combinations */}
                    {(() => {
                      const pricingList = parseArray(selectedMerchant.pricingCombinations);
                      if (pricingList.length === 0) return null;
                      return (
                        <div style={{ padding: 16, backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 10 }}>
                            Paper Rate Matrix ({pricingList.length} combinations)
                          </div>
                          <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                              <thead>
                                <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left', color: '#64748B' }}>
                                  <th style={{ padding: '8px 10px' }}>Size</th>
                                  <th style={{ padding: '8px 10px' }}>GSM / Texture</th>
                                  <th style={{ padding: '8px 10px' }}>Mode</th>
                                  <th style={{ padding: '8px 10px', textAlign: 'right' }}>Rate (₹)</th>
                                </tr>
                              </thead>
                              <tbody>
                                {pricingList.map((pc: any, idx: number) => (
                                  <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                                    <td style={{ padding: '8px 10px', fontWeight: 600 }}>{pc.paperSize || 'A4'}</td>
                                    <td style={{ padding: '8px 10px', color: '#475569' }}>{pc.paperTexture || 'Plain Paper'} {pc.gsm ? `(${pc.gsm})` : ''}</td>
                                    <td style={{ padding: '8px 10px' }}>{pc.printMode || 'B&W'}</td>
                                    <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#0F172A' }}>
                                      ₹{Number(pc.pricePerUnit || pc.price || 0).toFixed(2)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* TAB 4: ADMIN COMMENTS & DOUBTS (VISIBLE TO MERCHANT) */}
                {drawerTab === 'comments' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Information Notice */}
                    <div
                      style={{
                        padding: '12px 16px',
                        borderRadius: 10,
                        backgroundColor: '#EFF6FF',
                        border: '1px solid #BFDBFE',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <MessageSquare size={18} color="#2563EB" />
                      <div style={{ fontSize: 12, color: '#1E40AF', lineHeight: 1.5 }}>
                        <strong>Two-way Merchant Review Chat:</strong> Questions or doubts added here are shown directly on the merchant portal and in their submission review modal.
                      </div>
                    </div>

                    {/* New Comment Input Box */}
                    <div style={{ padding: 16, backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <label style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A' }}>
                        Write a Query / Comment for this Merchant
                      </label>
                      <textarea
                        rows={3}
                        value={newCommentText}
                        onChange={(e) => setNewCommentText(e.target.value)}
                        placeholder="e.g. GST certificate page 2 is missing. Please upload a clear scan so we can verify and approve."
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: '1px solid #CBD5E1',
                          fontSize: 13,
                          outline: 'none',
                          resize: 'vertical',
                          boxSizing: 'border-box',
                        }}
                      />

                      {/* Quick Templates */}
                      <div>
                        <span style={{ fontSize: 11, fontWeight: 600, color: '#64748B', display: 'block', marginBottom: 4 }}>
                          Quick Templates:
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {[
                            'Please upload a clearer copy of GST certificate',
                            'Please upload storefront photo showing the shop signboard',
                            'Please verify and re-enter your UPI ID for payouts',
                            'Please provide your valid Shop & Establishment License',
                          ].map((tmpl, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setNewCommentText(tmpl)}
                              style={{
                                padding: '3px 8px',
                                borderRadius: 6,
                                backgroundColor: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                color: '#475569',
                                fontSize: 11,
                                cursor: 'pointer',
                                textAlign: 'left',
                              }}
                            >
                              + {tmpl}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Comment Action Buttons */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                        <button
                          type="button"
                          disabled={isSendingComment || !newCommentText.trim()}
                          onClick={() => handleSendComment()}
                          style={{
                            padding: '8px 14px',
                            borderRadius: 8,
                            backgroundColor: '#F1F5F9',
                            color: '#334155',
                            border: '1px solid #CBD5E1',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: newCommentText.trim() ? 'pointer' : 'not-allowed',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <Send size={13} />
                          <span>Post Note (Keep Pending)</span>
                        </button>
                        <button
                          type="button"
                          disabled={isSendingComment || !newCommentText.trim()}
                          onClick={() => handleSendComment('action_required')}
                          style={{
                            padding: '8px 16px',
                            borderRadius: 8,
                            backgroundColor: '#D97706',
                            color: '#FFFFFF',
                            border: 'none',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: newCommentText.trim() ? 'pointer' : 'not-allowed',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <AlertTriangle size={13} />
                          <span>Request Changes (Notify Merchant)</span>
                        </button>
                      </div>
                    </div>

                    {/* Comments History Thread */}
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 10 }}>
                        Review Thread History ({commentsList.length})
                      </div>
                      {commentsList.length === 0 ? (
                        <div
                          style={{
                            padding: '24px 20px',
                            textAlign: 'center',
                            backgroundColor: '#F8FAFC',
                            borderRadius: 10,
                            border: '1px dashed #CBD5E1',
                            color: '#64748B',
                            fontSize: 12.5,
                          }}
                        >
                          No doubts or comments recorded yet. If you have questions before approving, write them above.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {commentsList.map((comm: any, idx: number) => (
                            <div
                              key={comm.id || idx}
                              style={{
                                padding: '12px 16px',
                                backgroundColor: '#FFFFFF',
                                border: '1px solid #E2E8F0',
                                borderRadius: 10,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 4,
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span style={{ fontSize: 12, fontWeight: 700, color: '#5000F6' }}>
                                    {comm.author || 'Admin Team'}
                                  </span>
                                  {comm.statusChange && (
                                    <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 4, backgroundColor: '#FEF3C7', color: '#92400E' }}>
                                      Marked: {comm.statusChange}
                                    </span>
                                  )}
                                </div>
                                <span style={{ fontSize: 11, color: '#94A3B8' }}>
                                  {comm.createdAt ? new Date(comm.createdAt).toLocaleString() : 'Recently'}
                                </span>
                              </div>
                              <div style={{ fontSize: 13, color: '#1E293B', lineHeight: 1.5, marginTop: 2 }}>
                                {comm.text}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Sticky Action Bar */}
              <div
                style={{
                  padding: '16px 24px',
                  borderTop: '1px solid #E2E8F0',
                  backgroundColor: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#0F172A' }}>
                    Approval & Verification Action
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>
                    Verify documents before approving store to go live
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {selectedMerchant.status !== 'Verified' && (
                    <button
                      type="button"
                      onClick={() => setDrawerTab('comments')}
                      style={{
                        padding: '9px 14px',
                        borderRadius: 8,
                        border: '1px solid #E2E8F0',
                        backgroundColor: '#F8FAFC',
                        color: '#475569',
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <MessageSquare size={14} color="#64748B" />
                      <span>Have Doubts?</span>
                    </button>
                  )}

                  {selectedMerchant.status !== 'Verified' && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleUpdateStatus(selectedMerchant.shopId, 'approved')}
                      style={{
                        padding: '10px 18px',
                        borderRadius: 8,
                        border: 'none',
                        backgroundColor: '#10B981',
                        color: '#FFFFFF',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: isUpdating ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        boxShadow: '0 2px 8px rgba(16,185,129,0.3)',
                      }}
                    >
                      <CheckCircle2 size={16} />
                      <span>Approve & Verify Print Shop</span>
                    </button>
                  )}

                  {selectedMerchant.status !== 'Inactive' && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleUpdateStatus(selectedMerchant.shopId, 'rejected')}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 8,
                        border: '1px solid #FCA5A5',
                        backgroundColor: '#FEF2F2',
                        color: '#DC2626',
                        fontWeight: 600,
                        fontSize: 12.5,
                        cursor: isUpdating ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Ban size={14} />
                      <span>Suspend</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </Drawer>

      {/* Document / Photo Lightbox Preview Modal */}
      {previewMedia && (
        <div
          onClick={() => setPreviewMedia(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            backgroundColor: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            animation: 'fadeIn 0.2s ease-in-out',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 820,
              maxHeight: '90vh',
              backgroundColor: '#FFFFFF',
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                padding: '14px 20px',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#F8FAFC',
              }}
            >
              <div>
                <span style={{ fontWeight: 700, fontSize: 14, color: '#0F172A' }}>
                  {previewMedia.name}
                </span>
                {previewMedia.type && (
                  <span style={{ fontSize: 11, color: '#64748B', marginLeft: 8, padding: '2px 6px', backgroundColor: '#E2E8F0', borderRadius: 4 }}>
                    {previewMedia.type}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {previewMedia.url && (
                  <a
                    href={resolveDocUrl(previewMedia.url)}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#5000F6',
                      textDecoration: 'none',
                      padding: '4px 10px',
                      borderRadius: 6,
                      backgroundColor: '#F5F3FF',
                      border: '1px solid #DDD6FE',
                    }}
                  >
                    <ExternalLink size={12} />
                    <span>Open in New Tab</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewMedia(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#64748B',
                    fontWeight: 700,
                    fontSize: 13,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <X size={16} />
                  <span>Close</span>
                </button>
              </div>
            </div>
            <div
              style={{
                padding: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'auto',
                backgroundColor: '#0F172A',
                minHeight: 340,
              }}
            >
              {(() => {
                const finalUrl = resolveDocUrl(previewMedia.url);
                const isPdf = previewMedia.url.includes('.pdf') || previewMedia.name?.toLowerCase().endsWith('.pdf');
                const isImg = !isPdf && (
                  previewMedia.url.startsWith('data:image') ||
                  previewMedia.url.includes('.png') ||
                  previewMedia.url.includes('.jpg') ||
                  previewMedia.url.includes('.jpeg') ||
                  previewMedia.url.includes('.webp') ||
                  previewMedia.type === 'Storefront Photo'
                );

                if (isImg) {
                  return (
                    <img
                      src={finalUrl}
                      alt={previewMedia.name}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '72vh',
                        objectFit: 'contain',
                        borderRadius: 8,
                        boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                      }}
                      onError={(e) => {
                        (e.currentTarget as any).src = 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=800&q=80';
                      }}
                    />
                  );
                }

                return (
                  <iframe
                    src={finalUrl}
                    title={previewMedia.name}
                    style={{ width: '100%', height: '70vh', border: 'none', borderRadius: 8, backgroundColor: '#FFFFFF' }}
                  />
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
