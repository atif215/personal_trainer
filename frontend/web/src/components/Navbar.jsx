import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiLogOut, FiMenu } from 'react-icons/fi';

const Navbar = ({ user, setUser }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    navigate('/login');
  };

  return (
    <nav className="bg-white shadow-md">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <Link to="/dashboard" className="text-2xl font-bold text-blue-600">
          💪 Personal Trainer
        </Link>

        {user && (
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="hover:text-blue-600">
              Dashboard
            </Link>
            <Link to="/sessions" className="hover:text-blue-600">
              Sessions
            </Link>
            <Link to="/programs" className="hover:text-blue-600">
              Programs
            </Link>
            {user.role === 'client' && (
              <>
                <Link to="/progress" className="hover:text-blue-600">
                  Progress
                </Link>
                <Link to="/gamification" className="hover:text-blue-600">
                  Achievements
                </Link>
              </>
            )}
            <button onClick={handleLogout} className="flex items-center gap-2 btn-secondary">
              <FiLogOut /> Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
