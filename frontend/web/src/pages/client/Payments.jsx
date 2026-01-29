/**
 * Client Payments Page
 * Manage billing, invoices, and subscription
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useApi } from '../../hooks/useApi';
import { apiCall } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function PaymentsPage() {
  const { user } = useAuth();
  const { data: payments, loading, execute: fetchPayments } = useApi(apiCall.client.getPayments);
  const [activeTab, setActiveTab] = useState('invoices');

  useEffect(() => {
    fetchPayments();
  }, []);

  if (loading) return <LoadingSpinner message="Loading payments..." />;

  return (
    <div style={{ padding: '30px', maxWidth: '900px' }}>
      <h1 style={{ marginBottom: '30px' }}>💳 Payments & Billing</h1>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '30px', borderBottom: '1px solid #ddd' }}>
        {['invoices', 'subscription', 'methods'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '12px 20px',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              fontWeight: activeTab === tab ? '600' : '500',
              color: activeTab === tab ? '#667eea' : '#999',
              borderBottom: activeTab === tab ? '2px solid #667eea' : 'none',
              marginBottom: '-1px',
              fontSize: '14px',
              textTransform: 'capitalize',
            }}
          >
            {tab === 'invoices' && '📄 Invoices'}
            {tab === 'subscription' && '📅 Subscription'}
            {tab === 'methods' && '💳 Payment Methods'}
          </button>
        ))}
      </div>

      {/* Invoices Tab */}
      {activeTab === 'invoices' && (
        <div style={{ display: 'grid', gap: '15px' }}>
          {payments && payments.invoices && payments.invoices.length > 0 ? (
            payments.invoices.map((invoice) => (
              <div
                key={invoice.id}
                style={{
                  background: 'white',
                  padding: '20px',
                  borderRadius: '12px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  display: 'grid',
                  gridTemplateColumns: '2fr 1fr 1fr 1fr',
                  gap: '15px',
                  alignItems: 'center',
                }}
              >
                <div>
                  <p style={{ margin: '0 0 5px 0', fontWeight: '600' }}>
                    Invoice #{invoice.number || '---'}
                  </p>
                  <p style={{ margin: 0, fontSize: '12px', color: '#999' }}>
                    {invoice.date || 'Date not available'}
                  </p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ margin: 0, fontWeight: '600', fontSize: '16px' }}>
                    £{invoice.amount || '0.00'}
                  </p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <span
                    style={{
                      background: invoice.status === 'paid' ? '#e8f5e9' : '#fff3cd',
                      color: invoice.status === 'paid' ? '#28a745' : '#ff9800',
                      padding: '6px 12px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: '600',
                    }}
                  >
                    {invoice.status === 'paid' ? '✓ Paid' : '⏳ Pending'}
                  </span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <button
                    style={{
                      background: '#667eea',
                      color: 'white',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '600',
                      cursor: 'pointer',
                    }}
                  >
                    📥 Download
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div
              style={{
                background: 'white',
                padding: '40px',
                borderRadius: '12px',
                textAlign: 'center',
                color: '#999',
              }}
            >
              <p>No invoices yet</p>
            </div>
          )}
        </div>
      )}

      {/* Subscription Tab */}
      {activeTab === 'subscription' && (
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ margin: '0 0 10px 0' }}>Current Subscription</h3>
            <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>
              {payments?.subscription?.plan || 'No active subscription'}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
            <div>
              <p style={{ margin: '0 0 5px 0', color: '#999', fontSize: '12px' }}>
                BILLING CYCLE
              </p>
              <p style={{ margin: 0, fontWeight: '600' }}>
                {payments?.subscription?.billing_cycle || 'Monthly'}
              </p>
            </div>
            <div>
              <p style={{ margin: '0 0 5px 0', color: '#999', fontSize: '12px' }}>
                RENEWAL DATE
              </p>
              <p style={{ margin: 0, fontWeight: '600' }}>
                {payments?.subscription?.renewal_date || 'N/A'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              style={{
                flex: 1,
                background: '#667eea',
                color: 'white',
                border: 'none',
                padding: '12px',
                borderRadius: '6px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              Upgrade Plan
            </button>
            <button
              style={{
                flex: 1,
                background: '#ff6b6b',
                color: 'white',
                border: 'none',
                padding: '12px',
                borderRadius: '6px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              Cancel Subscription
            </button>
          </div>
        </div>
      )}

      {/* Payment Methods Tab */}
      {activeTab === 'methods' && (
        <div style={{ display: 'grid', gap: '15px' }}>
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ margin: '0 0 5px 0', fontWeight: '600' }}>💳 Visa ending in 4242</p>
                <p style={{ margin: 0, fontSize: '12px', color: '#999' }}>Expires 12/26</p>
              </div>
              <span
                style={{
                  background: '#e8f5e9',
                  color: '#28a745',
                  padding: '6px 12px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  fontWeight: '600',
                }}
              >
                ✓ Default
              </span>
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
              <button
                style={{
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Edit
              </button>
              <button
                style={{
                  background: '#ff6b6b',
                  color: 'white',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Remove
              </button>
            </div>
          </div>

          <button
            style={{
              background: 'white',
              border: '2px dashed #667eea',
              color: '#667eea',
              padding: '20px',
              borderRadius: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            + Add Payment Method
          </button>
        </div>
      )}
    </div>
  );
}
