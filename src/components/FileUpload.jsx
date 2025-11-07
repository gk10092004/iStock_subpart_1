import React, { useState } from 'react';
import Papa from 'papaparse';

const FileUpload = ({ onDataLoaded }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setIsLoading(true);
      setProgress(10);
      
      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        complete: (results) => {
          setProgress(90);
          setTimeout(() => {
            onDataLoaded(results.data);
            setProgress(100);
            setTimeout(() => {
              setIsLoading(false);
              setProgress(0);
            }, 300);
          }, 100);
        },
        error: (error) => {
          console.error('Error parsing CSV:', error);
          alert('Error loading file. Please check the CSV format.');
          setIsLoading(false);
          setProgress(0);
        }
      });
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-4">Upload CSV</h2>
      <input
        type="file"
        accept=".csv"
        onChange={handleFileChange}
        disabled={isLoading}
        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100 disabled:opacity-50 disabled:cursor-not-allowed"
      />
      {isLoading && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-blue-600">Loading CSV...</span>
            <span className="text-sm font-bold text-blue-800">{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            >
              <div className="h-full w-full bg-white/30 animate-pulse"></div>
            </div>
          </div>
          <p className="text-xs text-gray-600 mt-2">Please wait while we process your file...</p>
        </div>
      )}
    </div>
  );
};

export default FileUpload;