import React, { useState, useEffect } from 'react';
import API from '../services/api';

const Programs = () => {
  const [programs, setPrograms] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState('');

  useEffect(() => {
    fetchData();
    const token = localStorage.getItem('token');
    if (token) {
      const decoded = JSON.parse(atob(token.split('.')[1]));
      setUserRole(decoded.role);
    }
  }, []);

  const fetchData = async () => {
    try {
      const [programsRes, enrollmentsRes] = await Promise.all([
        API.get('/api/programs'),
        API.get('/api/programs/client/enrollments').catch(() => ({ data: [] })),
      ]);
      setPrograms(programsRes.data);
      setEnrollments(enrollmentsRes.data);
    } catch (error) {
      console.error('Failed to fetch programs:', error);
    } finally {
      setLoading(false);
    }
  };

  const enrollProgram = async (programId) => {
    try {
      await API.post(`/api/programs/${programId}/enroll`);
      alert('Enrolled in program successfully!');
      fetchData();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to enroll');
    }
  };

  if (loading) return <div className="text-center p-8">Loading...</div>;

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-4xl font-bold mb-8">Training Programs</h1>

      {userRole === 'client' && enrollments.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-4">Your Enrolled Programs</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {enrollments.map((enrollment) => (
              <div key={enrollment.id} className="card bg-blue-50 border-2 border-blue-200">
                <h3 className="text-xl font-semibold mb-2">{enrollment.name}</h3>
                <p className="text-gray-600 mb-2">{enrollment.description}</p>
                <div className="space-y-1 text-sm">
                  <p>Type: {enrollment.program_type}</p>
                  <p>Level: {enrollment.difficulty_level}</p>
                  <p>Duration: {enrollment.duration_weeks} weeks</p>
                  <p>Status: {enrollment.is_completed ? '✅ Completed' : '🔄 In Progress'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <h2 className="text-2xl font-bold mb-4">Available Programs</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {programs.map((program) => (
          <div key={program.id} className="card">
            <h3 className="text-xl font-semibold mb-2">{program.name}</h3>
            <p className="text-gray-600 mb-3">{program.description}</p>
            <div className="space-y-1 text-sm text-gray-600 mb-4">
              <p>👨‍🏫 by {program.first_name} {program.last_name}</p>
              <p>Type: {program.program_type}</p>
              <p>Level: {program.difficulty_level || 'All levels'}</p>
              <p>Duration: {program.duration_weeks} weeks</p>
            </div>
            {userRole === 'client' && (
              <button onClick={() => enrollProgram(program.id)} className="btn-primary w-full">
                Enroll Now
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Programs;
