import React from 'react';

/**
 * RevenueChart Component
 * Displays revenue trends over time with line-like visualization
 * Shows total, refunded, and net revenue
 */
const RevenueChart = ({ data, title = 'Revenue Trend', height = 300 }) => {
  if (!data || data.length === 0) {
    return (
      <div className="w-full p-6 bg-gray-50 rounded-lg text-center">
        <p className="text-gray-600">No revenue data available</p>
      </div>
    );
  }

  const maxRevenue = Math.max(...data.map(d => d.revenue || 0));
  const chartHeight = height - 60;

  return (
    <div className="w-full bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      
      <div className="overflow-x-auto">
        <div style={{ minWidth: `${data.length * 100}px` }} className="flex items-end gap-3 h-80 pt-4">
          {data.map((item, idx) => {
            const netHeight = (item.net / maxRevenue) * chartHeight;
            const refundedHeight = (item.refunded / maxRevenue) * chartHeight;

            return (
              <div
                key={idx}
                className="flex-1 flex flex-col items-center justify-flex-end min-w-20"
              >
                {/* Stacked column showing revenue breakdown */}
                <div className="relative w-full flex flex-col items-center justify-flex-end" style={{ height: `${chartHeight}px` }}>
                  {/* Net revenue (green) */}
                  <div
                    className="w-8 bg-gradient-to-t from-green-500 to-green-400 rounded-t"
                    style={{ height: `${netHeight}px`, minHeight: '4px' }}
                    title={`Net: £${item.net.toFixed(2)}`}
                  />
                  
                  {/* Refunded (red) */}
                  {refundedHeight > 0 && (
                    <div
                      className="w-8 bg-red-400"
                      style={{ height: `${refundedHeight}px`, minHeight: '2px' }}
                      title={`Refunded: £${item.refunded.toFixed(2)}`}
                    />
                  )}
                </div>

                {/* Labels */}
                <p className="text-xs text-gray-600 mt-2 text-center truncate w-full font-medium">
                  {item.month}
                </p>
                <p className="text-xs text-green-600 font-semibold">
                  £{item.net.toFixed(0)}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-4 mt-6 justify-center text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-500 rounded"></div>
          <span className="text-gray-700">Net Revenue</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-400 rounded"></div>
          <span className="text-gray-700">Refunded</span>
        </div>
      </div>
    </div>
  );
};

export default RevenueChart;
