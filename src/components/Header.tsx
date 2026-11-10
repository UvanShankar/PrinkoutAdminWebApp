import React, { useState, useRef, useEffect } from 'react';
import { ExternalLink, ChevronDown, LogOut, Shield } from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle: string;
  breadcrumb?: string;
  adminName?: string;
  adminEmail?: string;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  breadcrumb,
  adminName = 'Sabarish S',
  adminEmail = 'admin@prinkout.com',
  onLogout,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initial = adminName ? adminName.charAt(0).toUpperCase() : 'A';

  return (
    <header
      style={{
        height: 70,
        backgroundColor: '#FFFFFF',
        borderBottom: '1px solid #E2E8F0',
        padding: '0 32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
        position: 'sticky',
        top: 0,
        zIndex: 20,
      }}
    >
      {/* Title & Subtitle */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {breadcrumb && (
            <span style={{ fontSize: 13, color: '#64748B', fontWeight: 500 }}>
              {breadcrumb} ›
            </span>
          )}
          <h1
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: '#0F172A',
              margin: 0,
              letterSpacing: '-0.01em',
            }}
          >
            {title}
          </h1>
        </div>
        <p style={{ fontSize: 12, color: '#64748B', margin: '2px 0 0', fontWeight: 400 }}>
          {subtitle}
        </p>
      </div>

      {/* Right Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <a
          href="https://prinkout.com"
          target="_blank"
          rel="noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 12,
            color: '#475569',
            textDecoration: 'none',
            padding: '6px 12px',
            borderRadius: 8,
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            fontWeight: 500,
            transition: 'all 0.15s ease',
          }}
        >
          <span>Live Site</span>
          <ExternalLink size={12} color="#64748B" />
        </a>

        {/* User Profile Pill with Dropdown */}
        <div ref={dropdownRef} style={{ position: 'relative' }}>
          <div
            onClick={() => setDropdownOpen(!dropdownOpen)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '4px 10px 4px 6px',
              borderRadius: 24,
              backgroundColor: dropdownOpen ? '#EEF2FF' : '#F8FAFC',
              border: dropdownOpen ? '1px solid #C7D2FE' : '1px solid #E2E8F0',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                backgroundColor: '#5000F6',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              {initial}
            </div>
            <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>{adminName}</div>
              <div style={{ fontSize: 10, color: '#64748B', fontWeight: 500 }}>Super Admin</div>
            </div>
            <ChevronDown
              size={14}
              color="#64748B"
              style={{
                transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.15s ease',
              }}
            />
          </div>

          {/* Profile Dropdown Menu */}
          {dropdownOpen && (
            <div
              style={{
                position: 'absolute',
                top: 44,
                right: 0,
                width: 240,
                backgroundColor: '#FFFFFF',
                borderRadius: 12,
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                border: '1px solid #E2E8F0',
                padding: '12px',
                zIndex: 50,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ padding: '6px 8px', borderBottom: '1px solid #F1F5F9' }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>{adminName}</div>
                <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>{adminEmail}</div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 6, padding: '2px 8px', borderRadius: 999, backgroundColor: '#EEF2FF', color: '#5000F6', fontSize: 10, fontWeight: 700 }}>
                  <Shield size={10} />
                  <span>Super Admin</span>
                </div>
              </div>

              {onLogout && (
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    onLogout();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: 'none',
                    backgroundColor: 'transparent',
                    color: '#EF4444',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background-color 0.15s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FEF2F2')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <LogOut size={14} color="#EF4444" />
                  <span>Sign Out of Admin</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
