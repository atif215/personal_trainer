import React, { useState, useEffect } from 'react';
import axios from 'axios';

const ProgramAssignment = ({ trainerId, onAssignmentComplete, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [loadingPrograms, setLoadingPrograms] = useState(true);
  const [error, setError] = useState('');
  const [programs, setPrograms] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedProgram, setSelectedProgram] = useState('');
  const [selectedClients, setSelectedClients] = useState([]);
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  // Fetch trainer's programs
  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        const response = await axios.get('/api/programs', {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        });

        // Filter programs created by this trainer
        const trainerPrograms = response.data.programs?.filter(
          (p) => p.trainer_id === trainerId
        ) || [];

        setPrograms(trainerPrograms);
        if (trainerPrograms.length > 0) {
          setSelectedProgram(trainerPrograms[0].id);
        }
      } catch (err) {
        setError('Failed to load programs');
      } finally {
        setLoadingPrograms(false);
      }
    };

    if (trainerId) {
      fetchPrograms();
    }
  }, [trainerId]);

  // Fetch trainer's clients
  useEffect(() => {
    const fetchClients = async () => {
      try {
        const response = await axios.get('/api/trainer/clients', {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        });

        setClients(response.data.clients || []);
      } catch (err) {
        console.error('Error fetching clients:', err);
      }
    };

    fetchClients();
  }, []);

  const handleClientToggle = (clientId) => {
    setSelectedClients((prev) => {
      if (prev.includes(clientId)) {
        return prev.filter((id) => id !== clientId);
      } else {
        return [...prev, clientId];
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Validate
      if (!selectedProgram) {
        setError('Please select a program');
        setLoading(false);
        return;
      }

      if (selectedClients.length === 0) {
        setError('Please select at least one client');
        setLoading(false);
        return;
      }

      // Assign program to each selected client
      const assignments = await Promise.all(
        selectedClients.map((clientId) =>
          axios.post(
            '/api/programs/enroll',
            {
              program_id: selectedProgram,
              client_id: clientId,
              start_date: startDate,
            },
            {
              headers: {
                Authorization: `Bearer ${localStorage.getItem('token')}`,
              },
            }
          )
        )
      );

      // Notify parent
      if (onAssignmentComplete) {
        onAssignmentComplete({
          program_id: selectedProgram,
          client_ids: selectedClients,
          count: assignments.length,
        });
      }

      // Close modal
      if (onClose) {
        onClose();
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          'Failed to assign program'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6 sticky top-0 bg-white">
          <h2 className="text-2xl font-bold text-gray-800">
            Assign Program to Clients
          </h2>
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          )}
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Program Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Program *
            </label>
            {loadingPrograms ? (
              <div className="text-gray-500">Loading programs...</div>
            ) : programs.length === 0 ? (
              <div className="text-gray-500">
                No programs found. Create one first.
              </div>
            ) : (
              <select
                value={selectedProgram}
                onChange={(e) => setSelectedProgram(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">-- Select a program --</option>
                {programs.map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.name} ({program.duration_weeks} weeks,{' '}
                    {program.difficulty_level})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Program Start Date *
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Client Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Select Clients to Assign Program *
            </label>
            {clients.length === 0 ? (
              <div className="text-gray-500">
                No clients found. Add clients first.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-3">
                {clients.map((client) => (
                  <label
                    key={client.id}
                    className="flex items-center p-2 hover:bg-gray-50 rounded cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedClients.includes(client.id)}
                      onChange={() => handleClientToggle(client.id)}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="ml-3 flex-1">
                      <span className="font-medium text-gray-900">
                        {client.first_name} {client.last_name}
                      </span>
                      <span className="text-gray-500 text-sm ml-2">
                        {client.email}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            )}
            {selectedClients.length > 0 && (
              <p className="mt-2 text-sm text-blue-600">
                {selectedClients.length} client(s) selected
              </p>
            )}
          </div>

          {/* Summary Box */}
          {selectedProgram && selectedClients.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-2">Assignment Summary</h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>
                  • Program: <strong>{programs.find(p => p.id === selectedProgram)?.name}</strong>
                </li>
                <li>
                  • Clients: <strong>{selectedClients.length}</strong>
                </li>
                <li>
                  • Start Date: <strong>{startDate}</strong>
                </li>
              </ul>
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-2 justify-end pt-4 border-t">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={
                loading ||
                !selectedProgram ||
                selectedClients.length === 0
              }
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition"
            >
              {loading ? 'Assigning...' : 'Assign Program'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProgramAssignment;
