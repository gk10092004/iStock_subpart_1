import React, { useState } from 'react';
import { 
  LineChart, 
  Line, 
  BarChart,
  Bar,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  ReferenceArea,
  ReferenceLine,
  ComposedChart
} from 'recharts';

const StockChart = ({ data, patterns }) => {
  const [showVolume, setShowVolume] = useState(false);
  const [showMA, setShowMA] = useState({ sma20: false, sma50: false, ema12: false });

  if (data.length === 0) return null;

  // Limit data to last 1000 points for performance
  const MAX_CHART_POINTS = 1000;
  const limitedData = data.length > MAX_CHART_POINTS 
    ? data.slice(-MAX_CHART_POINTS) 
    : data;

  // Calculate moving averages
  const calculateSMA = (data, period) => {
    return data.map((row, index) => {
      if (index < period - 1) return null;
      const slice = data.slice(index - period + 1, index + 1);
      const sum = slice.reduce((acc, val) => acc + val.Close, 0);
      return (sum / period).toFixed(2);
    });
  };

  const calculateEMA = (data, period) => {
    const k = 2 / (period + 1);
    let ema = null;
    return data.map((row, index) => {
      if (index < period - 1) return null;
      if (index === period - 1) {
        const slice = data.slice(0, period);
        const sum = slice.reduce((acc, val) => acc + val.Close, 0);
        ema = sum / period;
        return ema.toFixed(2);
      }
      ema = (row.Close - ema) * k + ema;
      return ema.toFixed(2);
    });
  };

  const sma20 = showMA.sma20 ? calculateSMA(limitedData, 20) : null;
  const sma50 = showMA.sma50 ? calculateSMA(limitedData, 50) : null;
  const ema12 = showMA.ema12 ? calculateEMA(limitedData, 12) : null;

  const chartData = limitedData.map((d, index) => ({
    date: new Date(d.Timestamp).toLocaleDateString(),
    timestamp: d.Timestamp,
    close: parseFloat(d.Close.toFixed(2)),
    volume: d.Volume || 0,
    sma20: sma20 ? parseFloat(sma20[index]) : null,
    sma50: sma50 ? parseFloat(sma50[index]) : null,
    ema12: ema12 ? parseFloat(ema12[index]) : null,
  }));

  // Extract support/resistance levels from patterns if available
  const supportLevels = patterns?.support?.slice(0, 3) || [];
  const resistanceLevels = patterns?.resistance?.slice(0, 3) || [];

  // Custom tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-gradient-to-br from-white to-blue-50 p-4 border-2 border-blue-300 rounded-xl shadow-2xl text-sm backdrop-blur-sm">
          <p className="font-bold text-blue-800 mb-2 border-b border-blue-200 pb-1">
            📅 {payload[0].payload.date}
          </p>
          <p className="text-blue-600 font-semibold">💰 Close: ${payload[0].value}</p>
          {showVolume && <p className="text-purple-600 font-semibold">📊 Volume: {payload[0].payload.volume.toLocaleString()}</p>}
          {showMA.sma20 && payload[0].payload.sma20 && <p className="text-green-600">📈 SMA(20): ${payload[0].payload.sma20}</p>}
          {showMA.sma50 && payload[0].payload.sma50 && <p className="text-orange-600">📈 SMA(50): ${payload[0].payload.sma50}</p>}
          {showMA.ema12 && payload[0].payload.ema12 && <p className="text-pink-600">📈 EMA(12): ${payload[0].payload.ema12}</p>}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-gradient-to-br from-white via-blue-50 to-purple-50 p-4 md:p-6 rounded-2xl shadow-xl border border-blue-100">
      {data.length > MAX_CHART_POINTS && (
        <div className="mb-4 bg-amber-50 border-l-4 border-amber-500 p-3 rounded">
          <p className="text-sm text-amber-800">
            <span className="font-bold">📊 Large Dataset:</span> Showing last {MAX_CHART_POINTS.toLocaleString()} of {data.length.toLocaleString()} records for optimal performance.
          </p>
        </div>
      )}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 space-y-3 md:space-y-0">
        <h2 className="text-xl md:text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          📈 Stock Price Chart
        </h2>
        
        {/* Chart Controls */}
        <div className="flex flex-wrap items-center gap-2 md:gap-4">
          <label className="flex items-center space-x-1 text-xs md:text-sm cursor-pointer bg-white px-2 py-1 rounded-lg shadow-sm hover:shadow-md transition-shadow">
            <input
              type="checkbox"
              checked={showVolume}
              onChange={(e) => setShowVolume(e.target.checked)}
              className="rounded text-purple-600"
            />
            <span className="font-medium">Volume</span>
          </label>
          
          <div className="flex items-center flex-wrap gap-2 border-l pl-2 md:pl-4">
            <span className="text-xs md:text-sm font-semibold text-gray-700">MA:</span>
            <label className="flex items-center space-x-1 text-xs md:text-sm cursor-pointer bg-white px-2 py-1 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <input
                type="checkbox"
                checked={showMA.sma20}
                onChange={(e) => setShowMA({...showMA, sma20: e.target.checked})}
                className="rounded text-green-600"
              />
              <span className="text-green-600 font-medium">SMA(20)</span>
            </label>
            <label className="flex items-center space-x-1 text-xs md:text-sm cursor-pointer bg-white px-2 py-1 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <input
                type="checkbox"
                checked={showMA.sma50}
                onChange={(e) => setShowMA({...showMA, sma50: e.target.checked})}
                className="rounded text-orange-600"
              />
              <span className="text-orange-600 font-medium">SMA(50)</span>
            </label>
            <label className="flex items-center space-x-1 text-xs md:text-sm cursor-pointer bg-white px-2 py-1 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <input
                type="checkbox"
                checked={showMA.ema12}
                onChange={(e) => setShowMA({...showMA, ema12: e.target.checked})}
                className="rounded text-pink-600"
              />
              <span className="text-pink-600 font-medium">EMA(12)</span>
            </label>
          </div>
        </div>
      </div>

      {/* Main Price Chart */}
      <ResponsiveContainer width="100%" height={window.innerWidth < 768 ? 300 : 450}>
        <ComposedChart data={chartData}>
          <defs>
            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
            </linearGradient>
            <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#a855f7" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#a855f7" stopOpacity={0.1}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e0e0ff" opacity={0.3} />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: window.innerWidth < 768 ? 10 : 12, fill: '#6b7280' }}
            interval={Math.floor(chartData.length / (window.innerWidth < 768 ? 5 : 10))}
          />
          <YAxis 
            yAxisId="price"
            domain={['auto', 'auto']}
            tick={{ fontSize: window.innerWidth < 768 ? 10 : 12, fill: '#6b7280' }}
          />
          {showVolume && (
            <YAxis 
              yAxisId="volume"
              orientation="right"
              tick={{ fontSize: window.innerWidth < 768 ? 10 : 12, fill: '#6b7280' }}
            />
          )}
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: window.innerWidth < 768 ? '12px' : '14px' }} />

          {/* Support and Resistance Lines */}
          {supportLevels.map((level, index) => (
            <ReferenceLine 
              key={`support-${index}`}
              y={parseFloat(level.level)} 
              yAxisId="price"
              stroke="#22c55e" 
              strokeWidth={2}
              strokeDasharray="5 5"
              label={{ 
                value: `Support: $${level.level}`, 
                position: 'left', 
                fill: '#22c55e', 
                fontSize: window.innerWidth < 768 ? 10 : 11,
                fontWeight: 'bold'
              }}
            />
          ))}
          {resistanceLevels.map((level, index) => (
            <ReferenceLine 
              key={`resistance-${index}`}
              y={parseFloat(level.level)} 
              yAxisId="price"
              stroke="#ef4444" 
              strokeWidth={2}
              strokeDasharray="5 5"
              label={{ 
                value: `Resistance: $${level.level}`, 
                position: 'left', 
                fill: '#ef4444', 
                fontSize: window.innerWidth < 768 ? 10 : 11,
                fontWeight: 'bold'
              }}
            />
          ))}

          {/* Price Cycles as shaded areas */}
          {patterns?.cycles?.map((cycle, index) => {
            const startIndex = chartData.findIndex(d => d.timestamp === cycle.start);
            const endIndex = chartData.findIndex(d => d.timestamp === cycle.end);
            if (startIndex !== -1 && endIndex !== -1) {
              return (
                <ReferenceArea 
                  key={`cycle-${index}`}
                  x1={chartData[startIndex]?.date}
                  x2={chartData[endIndex]?.date}
                  yAxisId="price"
                  stroke="#f59e0b" 
                  strokeOpacity={0.5}
                  fill="#fbbf24"
                  fillOpacity={0.15}
                />
              );
            }
            return null;
          })}

          {/* Volume bars */}
          {showVolume && (
            <Bar 
              dataKey="volume" 
              yAxisId="volume"
              fill="url(#colorVolume)"
              name="Volume"
              radius={[4, 4, 0, 0]}
            />
          )}

          {/* Price line */}
          <Line 
            type="monotone" 
            dataKey="close" 
            yAxisId="price"
            stroke="#3b82f6" 
            strokeWidth={3}
            dot={false}
            name="Close Price"
            activeDot={{ r: 8, fill: '#3b82f6', stroke: '#fff', strokeWidth: 2 }}
          />

          {/* Moving Averages */}
          {showMA.sma20 && (
            <Line 
              type="monotone" 
              dataKey="sma20" 
              yAxisId="price"
              stroke="#22c55e" 
              strokeWidth={2}
              dot={false}
              name="SMA(20)"
              strokeDasharray="5 5"
            />
          )}
          {showMA.sma50 && (
            <Line 
              type="monotone" 
              dataKey="sma50" 
              yAxisId="price"
              stroke="#f97316" 
              strokeWidth={2}
              dot={false}
              name="SMA(50)"
              strokeDasharray="5 5"
            />
          )}
          {showMA.ema12 && (
            <Line 
              type="monotone" 
              dataKey="ema12" 
              yAxisId="price"
              stroke="#ec4899" 
              strokeWidth={2}
              dot={false}
              name="EMA(12)"
              strokeDasharray="3 3"
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>

      {/* Chart Legend */}
      <div className="mt-4 text-xs md:text-sm text-gray-700 bg-gradient-to-r from-blue-50 to-purple-50 p-3 md:p-4 rounded-xl border border-blue-200">
        <p className="font-bold text-blue-800 mb-2">📊 Chart Features:</p>
        <ul className="list-disc list-inside space-y-1">
          <li><span className="text-green-600 font-semibold">Green dashed lines</span> indicate support levels 📉</li>
          <li><span className="text-red-600 font-semibold">Red dashed lines</span> indicate resistance levels 📈</li>
          <li><span className="text-amber-600 font-semibold">Amber shaded areas</span> show detected price cycles 🔄</li>
          <li className="text-blue-700">Toggle moving averages and volume to customize your view ⚙️</li>
        </ul>
      </div>
    </div>
  );
};

export default StockChart;