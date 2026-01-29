/**
 * Client Programs Page
 * View and manage training programs
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useApi } from '../../hooks/useApi';
import { apiCall } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function ProgramsPage() {
  const { user } = useAuth();
  const { data: programs, loading, execute: fetchPrograms } = useApi(apiCall.client.getPrograms);
  const [expandedProgram, setExpandedProgram] = useState(null);

  useEffect(() => {
    fetchPrograms();
  }, []);

  if (loading) return <LoadingSpinner message="Loading programs..." />;

  return (
    <div style={{ padding: '30px' }}>
      <h1 style={{ marginBottom: '30px' }}>💪 Training Programs</h1>

      <div style={{ display: 'grid', gap: '20px' }}>
        {programs && programs.length > 0 ? (
          programs.map((program) => (
            <div
              key={program.id}
              style={{
                background: 'white',
                borderRadius: '12px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                overflow: 'hidden',
              }}
            >
              {/* Program Header */}
              <div
                onClick={() =>
                  setExpandedProgram(expandedProgram === program.id ? null : program.id)
                }
                style={{
                  padding: '20px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <h2 style={{ margin: '0 0 5px 0' }}>{program.name || 'Program'}</h2>
                  <p style={{ margin: 0, opacity: 0.9, fontSize: '14px' }}>
                    {program.duration || '8'} weeks • {program.frequency || '3x'} per week
                  </p>
                </div>
                <span style={{ fontSize: '24px' }}>
                  {expandedProgram === program.id ? '▼' : '▶'}
                </span>
              </div>

              {/* Program Details */}
              {expandedProgram === program.id && (
                <div style={{ padding: '20px' }}>
                  <p style={{ marginBottom: '15px', color: '#666' }}>
                    {program.description || 'Program description not available'}
                  </p>

                  {/* Progress */}
                  <div style={{ marginBottom: '20px' }}>
                    <p style={{ margin: '0 0 10px 0', fontWeight: '600' }}>
                      Progress: {program.progress || 0}%
                    </p>
                    <div
                      style={{
                        width: '100%',
                        height: '8px',
                        background: '#f0f0f0',
                        borderRadius: '4px',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${program.progress || 0}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                          transition: 'width 0.3s',
                        }}
                      />
                    </div>
                  </div>

                  {/* Exercises */}
                  <div>
                    <h3 style={{ margin: '15px 0 10px 0' }}>🏋️ Exercises</h3>
                    <div style={{ display: 'grid', gap: '8px' }}>
                      {program.exercises && program.exercises.length > 0 ? (
                        program.exercises.map((exercise, idx) => (
                          <div
                            key={idx}
                            style={{
                              padding: '10px',
                              background: '#f5f5f5',
                              borderRadius: '6px',
                              fontSize: '14px',
                            }}
                          >
                            <span style={{ fontWeight: '600' }}>{exercise.name}</span>
                            <span style={{ color: '#999', marginLeft: '10px' }}>
                              {exercise.sets} sets × {exercise.reps} reps
                            </span>
                          </div>
                        ))
                      ) : (
                        <p style={{ color: '#999' }}>No exercises assigned yet</p>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                    <button
                      style={{
                        flex: 1,
                        background: '#28a745',
                        color: 'white',
                        border: 'none',
                        padding: '12px',
                        borderRadius: '6px',
                        fontWeight: '600',
                        cursor: 'pointer',
                      }}
                    >
                      ✓ Mark as Complete
                    </button>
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
                      📝 View Details
                    </button>
                  </div>
                </div>
              )}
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
            <p style={{ fontSize: '16px' }}>💪 No programs assigned yet</p>
            <p style={{ fontSize: '14px' }}>Contact your trainer to get started</p>
          </div>
        )}
      </div>
    </div>
  );
}
