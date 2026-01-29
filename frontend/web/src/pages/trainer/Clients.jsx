/**
 * Trainer Clients Management Page
 * Manage and track all clients
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useApi } from '../../hooks/useApi';
import { apiCall } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function ClientsPage() {
  const { user } = useAuth();
  const { data: clients, loading, execute: fetchClients } = useApi(apiCall.trainer.getClients);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);

  useEffect(() => {
    fetchClients();
  }, []);

  const filteredClients =
    clients && searchTerm
      ? clients.filter(
          (c) =>
            c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.email?.toLowerCase().includes(searchTerm.toLowerCase())
        )
      : clients;

  if (loading) return <LoadingSpinner message="Loading clients..." />;

  return (
    <div style={{ padding: '30px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1 style={{ margin: 0 }}>👥 My Clients</h1>
        <button
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            padding: '12px 24px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
          }}
        >
          + Add Client
        </button>
      </div>

      {/* Search */}
      <div style={{ marginBottom: '20px' }}>
        <input
          type="text"
          placeholder="Search clients by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            padding: '12px',
            border: '1px solid #ddd',
            borderRadius: '8px',
            fontSize: '14px',
            boxSizing: 'border-box',
          }}
        />
      </div>

      {/* Clients Table */}
      <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
        {filteredClients && filteredClients.length > 0 ? (
          <div>
            {filteredClients.map((client, idx) => (
              <div
                key={client.id}
                onClick={() => setSelectedClient(client)}
                style={{
                  padding: '15px 20px',
                  borderBottom: idx < filteredClients.length - 1 ? '1px solid #eee' : 'none',
                  display: 'grid',
                  gridTemplateColumns: '2fr 1fr 1fr 1fr auto',
                  gap: '15px',
                  alignItems: 'center',
                  cursor: 'pointer',
                  background: selectedClient?.id === client.id ? '#f5f5f5' : 'white',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#fafafa';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = selectedClient?.id === client.id ? '#f5f5f5' : 'white';
                }}
              >
                <div>
                  <p style={{ margin: '0 0 5px 0', fontWeight: '600' }}>
                    {client.name || 'Client'}
                  </p>
                  <p style={{ margin: 0, fontSize: '12px', color: '#999' }}>
                    {client.email || 'N/A'}
                  </p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ margin: 0, fontWeight: '600' }}>
                    {client.sessions_completed || 0}
                  </p>
                  <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#999' }}>
                    Sessions
                  </p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ margin: 0, fontWeight: '600' }}>
                    {client.progress || '0'}%
                  </p>
                  <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#999' }}>
                    Progress
                  </p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <span
                    style={{
                      background: client.status === 'active' ? '#e8f5e9' : '#f0f0f0',
                      color: client.status === 'active' ? '#28a745' : '#999',
                      padding: '4px 12px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: '600',
                    }}
                  >
                    {client.status === 'active' ? 'Active' : 'Inactive'}
                  </span>
                </div>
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
                  View
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ padding: '40px', textAlign: 'center', color: '#999' }}>
            <p>No clients found</p>
          </div>
        )}
      </div>
    </div>
  );
}
