import React from 'react';

/**
 * EngagementHeatmap Component
 * Displays engagement patterns as a heatmap (week/day grid)
 * Shows activity intensity with color gradients
 */
const EngagementHeatmap = ({ data, title = 'Engagement Heatmap', year = 2026 }) => {
  // Generate heatmap data (52 weeks x 7 days pattern)
  const weeks = data || Array(52).fill(null).map((_, weekIdx) =>
    Array(7).fill(null).map((_, dayIdx) => ({
      week: weekIdx,
      day: dayIdx,
      value: Math.floor(Math.random() * 10), // Mock data
      date: new Date(year, 0, 1 + (weekIdx * 7) + dayIdx),
    }))
  );

  const getColor = (value) => {
    if (value === 0) return 'bg-gray-100';
    if (value === 1) return 'bg-blue-100';
    if (value === 2) return 'bg-blue-200';
    if (value === 3) return 'bg-blue-300';
    if (value === 4) return 'bg-blue-400';
    if (value === 5) return 'bg-blue-500';
    if (value >= 6) return 'bg-blue-600';
    return 'bg-gray-100';
  };

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="w-full bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>

      <div className="overflow-x-auto">
        <div className="inline-block">
          {/* Day labels */}
          <div className="flex gap-1 mb-2">
            <div className="w-12" /> {/* Spacer for week numbers */}
            {dayLabels.map((day, idx) => (
              <div
                key={idx}
                className="w-6 h-6 text-center text-xs font-medium text-gray-600 flex items-center justify-center"
              >
                {day.charAt(0)}
              </div>
            ))}
          </div>

          {/* Heatmap grid */}
          {weeks.map((week, weekIdx) => (
            <div key={weekIdx} className="flex gap-1 mb-1">
              {/* Week number */}
              <div className="w-12 text-right text-xs text-gray-500 flex items-center justify-end pr-2">
                W{weekIdx + 1}
              </div>

              {/* Day cells */}
              {week.map((cell, dayIdx) => (
                <div
                  key={`${weekIdx}-${dayIdx}`}
                  className={`w-6 h-6 rounded-sm ${getColor(cell.value)} cursor-pointer hover:ring-2 hover:ring-offset-1 hover:ring-blue-400 transition-all`}
                  title={`${cell.date.toLocaleDateString('en-GB')}: ${cell.value} activities`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-start gap-4 mt-6 text-sm">
        <span className="text-gray-600">Less</span>
        <div className="flex gap-1">
          {[0, 1, 2, 3, 4, 5, 6].map((level) => (
            <div
              key={level}
              className={`w-4 h-4 rounded-sm ${getColor(level)}`}
            />
          ))}
        </div>
        <span className="text-gray-600">More</span>
      </div>

      {/* Alternative table view */}
      <div className="mt-6 pt-6 border-t">
        <p className="text-sm font-medium text-gray-900 mb-3">Weekly Summary</p>
        <div className="grid grid-cols-4 gap-4">
          {Array(4).fill(null).map((_, idx) => {
            const weekData = weeks[idx * 13];
            const total = weekData ? weekData.reduce((sum, day) => sum + day.value, 0) : 0;
            return (
              <div key={idx} className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-600 mb-1">
                  Week {idx * 13 + 1}
                </p>
                <p className="text-2xl font-bold text-blue-600">{total}</p>
                <p className="text-xs text-gray-600 mt-1">activities</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default EngagementHeatmap;
