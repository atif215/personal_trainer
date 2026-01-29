import React from 'react';

/**
 * CompletionChart Component
 * Displays completion rates as circular progress indicators
 * Shows percentage and labels
 */
const CompletionChart = ({ data, title = 'Completion Rates', columns = 3 }) => {
  if (!data || data.length === 0) {
    return (
      <div className="w-full p-6 bg-gray-50 rounded-lg text-center">
        <p className="text-gray-600">No completion data available</p>
      </div>
    );
  }

  const getColor = (percentage) => {
    if (percentage >= 80) return { bg: 'from-green-400 to-green-600', text: 'text-green-600' };
    if (percentage >= 60) return { bg: 'from-blue-400 to-blue-600', text: 'text-blue-600' };
    if (percentage >= 40) return { bg: 'from-yellow-400 to-yellow-600', text: 'text-yellow-600' };
    return { bg: 'from-red-400 to-red-600', text: 'text-red-600' };
  };

  return (
    <div className="w-full bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-6">{title}</h3>

      <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-${columns} gap-6`}>
        {data.map((item, idx) => {
          const colors = getColor(item.percentage);
          const circumference = 2 * Math.PI * 45;
          const offset = circumference - (item.percentage / 100) * circumference;

          return (
            <div key={idx} className="flex flex-col items-center">
              {/* Circular progress indicator */}
              <div className="relative w-32 h-32 mb-4">
                <svg className="w-full h-full transform -rotate-90">
                  {/* Background circle */}
                  <circle
                    cx="64"
                    cy="64"
                    r="45"
                    fill="none"
                    stroke="#e5e7eb"
                    strokeWidth="8"
                  />
                  {/* Progress circle */}
                  <circle
                    cx="64"
                    cy="64"
                    r="45"
                    fill="none"
                    stroke={`url(#gradient-${idx})`}
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    className="transition-all duration-500"
                  />
                  <defs>
                    <linearGradient
                      id={`gradient-${idx}`}
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#1e40af" />
                    </linearGradient>
                  </defs>
                </svg>

                {/* Center text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`text-3xl font-bold ${colors.text}`}>
                    {item.percentage}%
                  </span>
                  <span className="text-xs text-gray-600 mt-1">{item.label}</span>
                </div>
              </div>

              {/* Details */}
              <div className="text-center">
                <p className="font-semibold text-gray-900">{item.name}</p>
                {item.details && (
                  <p className="text-xs text-gray-600 mt-1">{item.details}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CompletionChart;
