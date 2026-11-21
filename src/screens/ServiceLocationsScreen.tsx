import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
  Edit2,
  Building2,
  Store,
  ShoppingBag,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  X,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { ServiceableLocation, ServiceabilityCheckResult } from '../types';
import { resolveCityFromLocation, cleanCityName } from '../utils/locationUtils';

export const ServiceLocationsScreen: React.FC = () => {
  const [locations, setLocations] = useState<ServiceableLocation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [editingLocation, setEditingLocation] = useState<ServiceableLocation | null>(null);

  // Form State
  const [formPincode, setFormPincode] = useState<string>('');
  const [formArea, setFormArea] = useState<string>('');
  const [formCity, setFormCity] = useState<string>('Chennai');
  const [formState, setFormState] = useState<string>('Tamil Nadu');
  const [formTier, setFormTier] = useState<string>('Campus Hub');
  const [formActive, setFormActive] = useState<boolean>(true);
  const [formNotes, setFormNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  // Sandbox Tester State
  const [testPincode, setTestPincode] = useState<string>('600036');
  const [testResult, setTestResult] = useState<ServiceabilityCheckResult | null>(null);
  const [testLoading, setTestLoading] = useState<boolean>(false);

  const fetchLocations = async () => {
    try {
      setLoading(true);
      const data = await api.getServiceableLocations();
      setLocations(data);
    } catch (err) {
      console.error('Failed to load serviceable locations', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  // Run initial test check
  useEffect(() => {
    handleRunTest('600036');
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleRunTest = async (pinToTest?: string) => {
    const pin = (pinToTest || testPincode).trim().replace(/\D/g, '');
    if (!pin || pin.length !== 6) return;
    try {
      setTestLoading(true);
      const res = await api.checkServiceability(pin);
      setTestResult(res);
    } catch (err) {
      console.error('Test check failed', err);
    } finally {
      setTestLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingLocation(null);
    setFormPincode('');
    setFormArea('');
    setFormCity('');
    setFormState('');
    setFormTier('Campus Hub');
    setFormActive(true);
    setFormNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (loc: ServiceableLocation) => {
    setEditingLocation(loc);
    setFormPincode(loc.pincode);
    setFormArea(loc.area || '');
    const cleanC = cleanCityName(loc.city);
    setFormCity(cleanC || resolveCityFromLocation(loc.pincode, loc.area) || '');
    setFormState(loc.state || '');
    setFormTier(loc.tier || 'Campus Hub');
    setFormActive(loc.active !== false);
    setFormNotes(loc.notes || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = formPincode.trim().replace(/\D/g, '');
    if (!cleanPin || cleanPin.length !== 6) {
      setFormError('Please enter a valid 6-digit postal pincode');
      return;
    }

    try {
      setSaving(true);
      setFormError(null);

      const resolvedCity = (formCity.trim() && formCity.trim().toLowerCase() !== 'general')
        ? formCity.trim()
        : (resolveCityFromLocation(cleanPin, formArea) || 'Tamil Nadu');

      const payload: ServiceableLocation = {
        pincode: cleanPin,
        area: formArea.trim() || `Zone ${cleanPin}`,
        city: resolvedCity,
        state: formState.trim() || 'Tamil Nadu',
        tier: formTier || 'Campus Hub',
        active: formActive,
        notes: formNotes.trim() || undefined,
        merchantsCount: editingLocation?.merchantsCount || 0,
        ordersCount: editingLocation?.ordersCount || 0,
      };

      await api.saveServiceableLocation(payload);
      await fetchLocations();
      setIsModalOpen(false);
      showToast(`Pincode ${cleanPin} successfully saved to DynamoDB serviceability registry.`);
      if (testPincode === cleanPin) {
        handleRunTest(cleanPin);
      }
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Failed to save serviceable location');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (loc: ServiceableLocation) => {
    try {
      const updated = { ...loc, active: !loc.active };
      await api.saveServiceableLocation(updated);
      setLocations((prev) =>
        prev.map((l) => (l.pincode === loc.pincode ? { ...l, active: !loc.active } : l))
      );
      showToast(`Pincode ${loc.pincode} service turned ${!loc.active ? 'ON (Active)' : 'OFF (Disabled / Coming Soon)'}.`);
      if (testPincode === loc.pincode) {
        handleRunTest(loc.pincode);
      }
    } catch (err) {
      alert('Failed to update location status');
    }
  };

  const handleDeleteLocation = async (pincode: string) => {
    if (!window.confirm(`Are you sure you want to remove pincode ${pincode} from serviceable areas? Users and merchants in this area will see 'Coming Soon'.`)) {
      return;
    }

    try {
      await api.deleteServiceableLocation(pincode);
      setLocations((prev) => prev.filter((l) => l.pincode !== pincode));
      showToast(`Pincode ${pincode} removed from serviceable areas.`);
      if (testPincode === pincode) {
        handleRunTest(pincode);
      }
    } catch (err) {
      alert('Failed to delete serviceable location');
    }
  };

  // Filtered Locations
  const filteredLocations = locations.filter((loc) => {
    const matchesSearch =
      loc.pincode.includes(searchQuery) ||
      loc.area.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.city.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCity = cityFilter === 'all' || loc.city.toLowerCase() === cityFilter.toLowerCase();
    return matchesSearch && matchesCity;
  });

  const activeCount = locations.filter((l) => l.active).length;
  const distinctCities = Array.from(
    new Set(
      locations
        .map((l) => (l.city && l.city.toLowerCase() !== 'general' ? l.city : resolveCityFromLocation(l.pincode, l.area)))
        .filter(Boolean)
    )
  );
  const totalMerchants = locations.reduce((sum, l) => sum + (l.merchantsCount || 0), 0);

  return (
    <div style={{ padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Toast Notification */}
      {toastMessage && (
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
            <span>{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#065F46', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
          <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Active Service Pincodes</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#5000F6', marginTop: 6 }}>
            {activeCount}
          </div>
          <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
            {locations.length - activeCount} in Coming Soon queue
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
          <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Covered Cities</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', marginTop: 6 }}>
            {distinctCities.length}
          </div>
          <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
            {distinctCities.join(', ') || 'No cities active'}
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
          <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Covered Print Merchants</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#10B981', marginTop: 6 }}>
            {totalMerchants}
          </div>
          <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
            Operating inside active zones
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: '18px 20px' }}>
          <div style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>Service Enforcement</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#10B981', marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={22} color="#10B981" />
            <span>100% Active</span>
          </div>
          <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
            Non-serviceable pincodes block checkout
          </div>
        </div>
      </div>

      {/* Live Pincode Sandbox Tester */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 16,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} color="#5000F6" />
            <span>Live Pincode Coverage Tester & Preview</span>
          </h3>
          <p style={{ fontSize: 12, color: '#64748B', margin: '4px 0 0' }}>
            Test any Indian postal pincode to see the exact real-time availability status students and print shops will experience.
          </p>
        </div>

        {/* Input & Live Result Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: 20, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <MapPin size={18} color="#94A3B8" style={{ position: 'absolute', left: 12, top: 12 }} />
              <input
                type="text"
                maxLength={6}
                value={testPincode}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setTestPincode(val);
                  if (val.length === 6) handleRunTest(val);
                }}
                placeholder="Enter 6-digit Pincode"
                style={{
                  width: '100%',
                  padding: '10px 14px 10px 38px',
                  borderRadius: 10,
                  border: '1px solid #CBD5E1',
                  fontSize: 16,
                  fontWeight: 700,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <button
              onClick={() => handleRunTest()}
              disabled={testLoading}
              style={{
                padding: '10px 18px',
                borderRadius: 10,
                backgroundColor: '#0F172A',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: 13,
                border: 'none',
                cursor: testLoading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <RefreshCw size={14} className={testLoading ? 'animate-spin' : ''} />
              <span>Verify</span>
            </button>
          </div>

          {/* Live Outcome Card */}
          {testResult && (
            <div
              style={{
                padding: '14px 18px',
                borderRadius: 12,
                backgroundColor: testResult.serviceable ? '#F0FDF4' : '#FEF3C7',
                border: testResult.serviceable ? '1px solid #BBF7D0' : '1px solid #FDE68A',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }}
            >
              {testResult.serviceable ? (
                <CheckCircle2 size={24} color="#16A34A" style={{ flexShrink: 0 }} />
              ) : (
                <Clock size={24} color="#D97706" style={{ flexShrink: 0 }} />
              )}
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 800,
                      color: testResult.serviceable ? '#15803D' : '#92400E',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    {testResult.serviceable ? '✓ Service Active & Available' : '⏳ Coming Soon (Unserviceable)'}
                  </span>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 700,
                      backgroundColor: testResult.serviceable ? '#DCFCE7' : '#FEF9C3',
                      color: testResult.serviceable ? '#15803D' : '#854D0E',
                    }}
                  >
                    PIN: {testResult.pincode}
                  </span>
                </div>
                <p style={{ fontSize: 12, color: testResult.serviceable ? '#166534' : '#78350F', margin: '3px 0 0', lineHeight: 1.4 }}>
                  {testResult.serviceable
                    ? `Customers in ${testResult.location?.area || testResult.pincode} can browse shops and place print orders. Registered merchants can fulfill print jobs.`
                    : `Customers and merchants in ${testResult.pincode} will see: "Prinkout is not available in your area yet. Coming soon! We will notify you when we launch."`}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Table Card */}
      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 16, padding: 24 }}>
        {/* Controls Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 20,
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 260 }}>
            {/* Search Input */}
            <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
              <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: 12, top: 11 }} />
              <input
                type="text"
                placeholder="Search by pincode, area, or city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 14px 9px 36px',
                  borderRadius: 8,
                  border: '1px solid #E2E8F0',
                  fontSize: 13,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* City Filter Pills */}
            <div style={{ display: 'flex', gap: 6 }}>
              {['all', ...distinctCities].map((city) => (
                <button
                  key={city}
                  onClick={() => setCityFilter(city)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 600,
                    border: cityFilter === city ? '1px solid #5000F6' : '1px solid #E2E8F0',
                    backgroundColor: cityFilter === city ? '#EEF2FF' : '#FFFFFF',
                    color: cityFilter === city ? '#5000F6' : '#64748B',
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                  }}
                >
                  {city === 'all' ? 'All Cities' : city}
                </button>
              ))}
            </div>
          </div>

          {/* Add Pincode Button */}
          <button
            onClick={handleOpenAddModal}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 18px',
              borderRadius: 8,
              backgroundColor: '#5000F6',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: 13,
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(80,0,246,0.25)',
            }}
          >
            <Plus size={16} />
            <span>Add Serviceable Pincode</span>
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#64748B', fontSize: 13 }}>
            Loading real serviceable locations from DynamoDB...
          </div>
        ) : filteredLocations.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#64748B', fontSize: 13 }}>
            No serviceable locations found matching your search.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #E2E8F0', color: '#64748B', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 14px', textAlign: 'left' }}>Pincode</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left' }}>Area / Campus / Landmark</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left' }}>City & State</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left' }}>Zone Tier</th>
                  <th style={{ padding: '10px 14px', textAlign: 'center' }}>Print Shops</th>
                  <th style={{ padding: '10px 14px', textAlign: 'center' }}>Live Orders</th>
                  <th style={{ padding: '10px 14px', textAlign: 'center' }}>Service (ON / OFF)</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLocations.map((loc) => (
                  <tr key={loc.pincode} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '14px 14px' }}>
                      <span
                        style={{
                          fontFamily: 'monospace',
                          fontWeight: 800,
                          fontSize: 14,
                          padding: '4px 10px',
                          borderRadius: 6,
                          backgroundColor: '#F1F5F9',
                          color: '#0F172A',
                          border: '1px solid #E2E8F0',
                        }}
                      >
                        {loc.pincode}
                      </span>
                    </td>
                    <td style={{ padding: '14px 14px' }}>
                      <div style={{ fontWeight: 700, color: '#0F172A' }}>{loc.area}</div>
                      {loc.notes && <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>{loc.notes}</div>}
                    </td>
                    <td style={{ padding: '14px 14px', color: '#475569' }}>
                      <div>{loc.city && loc.city.toLowerCase() !== 'general' ? loc.city : resolveCityFromLocation(loc.pincode, loc.area) || 'Tamil Nadu'}</div>
                      <div style={{ fontSize: 11, color: '#94A3B8' }}>{loc.state}</div>
                    </td>
                    <td style={{ padding: '14px 14px' }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          backgroundColor:
                            loc.tier === 'Campus Hub'
                              ? '#EEF2FF'
                              : loc.tier === 'Metro Hub'
                              ? '#FAF5FF'
                              : '#F8FAFC',
                          color:
                            loc.tier === 'Campus Hub'
                              ? '#5000F6'
                              : loc.tier === 'Metro Hub'
                              ? '#9333EA'
                              : '#475569',
                        }}
                      >
                        {loc.tier || 'Standard'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 14px', textAlign: 'center', fontWeight: 700, color: '#0F172A' }}>
                      {loc.merchantsCount || 0}
                    </td>
                    <td style={{ padding: '14px 14px', textAlign: 'center', fontWeight: 700, color: '#5000F6' }}>
                      {loc.ordersCount || 0}
                    </td>
                    <td style={{ padding: '14px 14px', textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                        {/* Interactive Toggle Switch */}
                        <button
                          type="button"
                          role="switch"
                          aria-checked={loc.active}
                          onClick={() => handleToggleStatus(loc)}
                          title={loc.active ? `Click to turn OFF (disable ${loc.pincode})` : `Click to turn ON (enable ${loc.pincode})`}
                          style={{
                            width: 44,
                            height: 24,
                            borderRadius: 12,
                            backgroundColor: loc.active ? '#10B981' : '#CBD5E1',
                            border: 'none',
                            cursor: 'pointer',
                            position: 'relative',
                            padding: 2,
                            display: 'inline-flex',
                            alignItems: 'center',
                            transition: 'background-color 0.2s ease',
                            outline: 'none',
                            boxShadow: loc.active ? '0 1px 4px rgba(16, 185, 129, 0.35)' : 'none',
                          }}
                        >
                          <span
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 10,
                              backgroundColor: '#FFFFFF',
                              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.25)',
                              transform: loc.active ? 'translateX(20px)' : 'translateX(0px)',
                              transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                              display: 'block',
                            }}
                          />
                        </button>

                        {/* Explicit ON / OFF Badge Button */}
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(loc)}
                          title={loc.active ? 'Turn OFF' : 'Turn ON'}
                          style={{
                            padding: '3px 10px',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 800,
                            letterSpacing: '0.04em',
                            border: loc.active ? '1px solid #A7F3D0' : '1px solid #E2E8F0',
                            backgroundColor: loc.active ? '#ECFDF5' : '#F1F5F9',
                            color: loc.active ? '#059669' : '#64748B',
                            cursor: 'pointer',
                            minWidth: 42,
                            textAlign: 'center',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {loc.active ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    </td>
                    <td style={{ padding: '14px 14px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          onClick={() => handleOpenEditModal(loc)}
                          title="Edit location"
                          style={{
                            padding: '6px',
                            borderRadius: 6,
                            border: '1px solid #E2E8F0',
                            backgroundColor: '#FFFFFF',
                            color: '#64748B',
                            cursor: 'pointer',
                          }}
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={() => handleDeleteLocation(loc.pincode)}
                          title="Delete pincode"
                          style={{
                            padding: '6px',
                            borderRadius: 6,
                            border: '1px solid #FEE2E2',
                            backgroundColor: '#FEF2F2',
                            color: '#DC2626',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Location Modal */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            backdropFilter: 'blur(3px)',
            padding: 16,
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 16,
              width: '100%',
              maxWidth: 520,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: '1px solid #F1F5F9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: '#EEF2FF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#5000F6',
                  }}
                >
                  <MapPin size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0 }}>
                    {editingLocation ? 'Edit Serviceable Pincode' : 'Add Serviceable Pincode'}
                  </h3>
                  <p style={{ fontSize: 11, color: '#64748B', margin: '2px 0 0' }}>
                    Only 6-digit Pincode is required. Remaining fields are optional metadata.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveLocation} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {formError && (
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
                  }}
                >
                  <AlertCircle size={16} color="#DC2626" />
                  <span>{formError}</span>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 6 }}>
                    Pincode * <span style={{ fontSize: 11, fontWeight: 400, color: '#5000F6' }}>(Required)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={formPincode}
                    onChange={(e) => {
                      const pin = e.target.value.replace(/\D/g, '');
                      setFormPincode(pin);
                      if (pin.length === 6 && (!formCity || formCity.toLowerCase() === 'general')) {
                        const autoCity = resolveCityFromLocation(pin, formArea);
                        if (autoCity) setFormCity(autoCity);
                      }
                    }}
                    disabled={!!editingLocation}
                    placeholder="e.g. 600036"
                    required
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid #CBD5E1',
                      fontSize: 14,
                      fontWeight: 700,
                      outline: 'none',
                      boxSizing: 'border-box',
                      backgroundColor: editingLocation ? '#F8FAFC' : '#FFFFFF',
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#64748B', display: 'block', marginBottom: 6 }}>
                    Area / Campus / Hub <span style={{ fontSize: 11, fontWeight: 400, color: '#94A3B8' }}>(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={formArea}
                    onChange={(e) => setFormArea(e.target.value)}
                    placeholder="e.g. IIT Madras Campus / Adyar (Optional)"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid #CBD5E1',
                      fontSize: 13,
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#64748B', display: 'block', marginBottom: 6 }}>
                    City <span style={{ fontSize: 11, fontWeight: 400, color: '#94A3B8' }}>(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    placeholder="e.g. Chennai (Optional)"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid #CBD5E1',
                      fontSize: 13,
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#64748B', display: 'block', marginBottom: 6 }}>
                    State <span style={{ fontSize: 11, fontWeight: 400, color: '#94A3B8' }}>(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={formState}
                    onChange={(e) => setFormState(e.target.value)}
                    placeholder="e.g. Tamil Nadu (Optional)"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid #CBD5E1',
                      fontSize: 13,
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#64748B', display: 'block', marginBottom: 6 }}>
                    Zone Classification Tier <span style={{ fontSize: 11, fontWeight: 400, color: '#94A3B8' }}>(Optional)</span>
                  </label>
                  <select
                    value={formTier}
                    onChange={(e) => setFormTier(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid #CBD5E1',
                      fontSize: 13,
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="Campus Hub">Campus Hub (Colleges/Universities)</option>
                    <option value="City Core">City Core (Commercial Print Market)</option>
                    <option value="Metro Hub">Metro Hub</option>
                    <option value="Tech Park">Tech Park / Corporate Hub</option>
                    <option value="Suburban">Suburban Zone</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 6 }}>
                    Operational Status
                  </label>
                  <select
                    value={formActive ? 'active' : 'inactive'}
                    onChange={(e) => setFormActive(e.target.value === 'active')}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid #CBD5E1',
                      fontSize: 13,
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="active">Active (Orders Allowed)</option>
                    <option value="inactive">Coming Soon (Preview Only)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 6 }}>
                  Launch Notes (Optional)
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="e.g. Launched Nov 2026, targeting engineering student printing"
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: '1px solid #CBD5E1',
                    fontSize: 13,
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    backgroundColor: '#FFFFFF',
                    color: '#64748B',
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: '9px 20px',
                    borderRadius: 8,
                    border: 'none',
                    backgroundColor: '#5000F6',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    boxShadow: '0 2px 8px rgba(80,0,246,0.25)',
                  }}
                >
                  {saving ? 'Saving to DynamoDB...' : 'Save Serviceable Location'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
