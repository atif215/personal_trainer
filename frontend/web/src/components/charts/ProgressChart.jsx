import React from 'react';

/**
 * ProgressChart Component
 * Displays client progress over time with visual representation
 * Can be used with Recharts or as standalone component
 */
const ProgressChart = ({ data, title = 'Progress Overview', height = 300 }) => {
  if (!data || data.length === 0) {
    return (
      <div className="w-full p-6 bg-gray-50 rounded-lg text-center">
        <p className="text-gray-600">No data available</p>
      </div>
    );
  }

  // Simple bar chart using CSS
  const maxValue = Math.max(...data.map(d => d.value || 0));

  return (
    <div className="w-full bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <div style={{ height: `${height}px` }} className="flex items-flex-end gap-4 justify-between">
        {data.map((item, idx) => (
          <div key={idx} className="flex-1 flex flex-col items-center justify-flex-end">
            <div
              className="w-full bg-gradient-to-t from-blue-500 to-blue-400 rounded-t"
              style={{
                height: `${(item.value / maxValue) * (height - 40)}px`,
                minHeight: '20px',
              }}
              title={`${item.label}: ${item.value}`}
            />
            <p className="text-xs text-gray-600 mt-2 text-center truncate w-full">
              {item.label}
            </p>
            <p className="text-sm font-semibold text-gray-900">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProgressChart;
