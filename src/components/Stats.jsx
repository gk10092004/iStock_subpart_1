import React from 'react';

const Stats = ({ data }) => {
  if (data.length === 0) return null;

  const getTotalRows = () => data.length;
  const getStartDate = () => new Date(data[0].Timestamp).toLocaleDateString();
  const getEndDate = () => new Date(data[data.length - 1].Timestamp).toLocaleDateString();
  
  // Optimized calculations for large datasets
  const getMinPrice = () => {
    let min = Infinity;
    for (let i = 0; i < data.length; i++) {
      const low = parseFloat(data[i].Low) || 0;
      if (low < min) min = low;
    }
    return min;
  };
  
  const getMaxPrice = () => {
    let max = -Infinity;
    for (let i = 0; i < data.length; i++) {
      const high = parseFloat(data[i].High) || 0;
      if (high > max) max = high;
    }
    return max;
  };
  
  const getAvgVolume = () => {
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      sum += parseFloat(data[i].Volume) || 0;
    }
    return (sum / data.length).toFixed(0);
  };

  return (
    <div className="bg-gradient-to-br from-white via-blue-50 to-purple-50 p-4 md:p-6 rounded-2xl shadow-xl border border-blue-100">
      <h2 className="text-xl md:text-2xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
        📊 Statistics
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-4 rounded-xl shadow-lg text-white transform transition-transform hover:scale-105">
          <p className="font-semibold text-blue-100 text-sm">Total Records</p>
          <p className="text-2xl md:text-3xl font-bold mt-1">{getTotalRows().toLocaleString()}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-4 rounded-xl shadow-lg text-white transform transition-transform hover:scale-105">
          <p className="font-semibold text-purple-100 text-sm">Date Range</p>
          <p className="text-xs md:text-sm font-bold mt-1">{getStartDate()}</p>
          <p className="text-xs md:text-sm font-bold">to {getEndDate()}</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 p-4 rounded-xl shadow-lg text-white transform transition-transform hover:scale-105">
          <p className="font-semibold text-green-100 text-sm">Min Price 📉</p>
          <p className="text-2xl md:text-3xl font-bold mt-1">₹{getMinPrice().toFixed(2)}</p>
        </div>
        <div className="bg-gradient-to-br from-red-500 to-red-600 p-4 rounded-xl shadow-lg text-white transform transition-transform hover:scale-105">
          <p className="font-semibold text-red-100 text-sm">Max Price 📈</p>
          <p className="text-2xl md:text-3xl font-bold mt-1">₹{getMaxPrice().toFixed(2)}</p>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 p-4 rounded-xl shadow-lg text-white transform transition-transform hover:scale-105">
          <p className="font-semibold text-amber-100 text-sm">Avg Volume 📊</p>
          <p className="text-2xl md:text-3xl font-bold mt-1">{getAvgVolume()}</p>
        </div>
        <div className="bg-gradient-to-br from-pink-500 to-pink-600 p-4 rounded-xl shadow-lg text-white transform transition-transform hover:scale-105">
          <p className="font-semibold text-pink-100 text-sm">Price Range</p>
          <p className="text-lg md:text-xl font-bold mt-1">₹{(getMaxPrice() - getMinPrice()).toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
};

export default Stats;