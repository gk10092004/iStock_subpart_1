import { useState, useEffect } from 'react';
import Papa from 'papaparse';
import { GoogleGenAI } from '@google/genai';
import FileUpload from './components/FileUpload';
import DataTable from './components/DataTable';
import Stats from './components/Stats';
import DateRangeSelector from './components/DateRangeSelector';
import StockChart from './components/StockChart';
import NaturalLanguageQuery from './components/NaturalLanguageQuery';
import GeminiAnalysis from './components/GeminiAnalysis';
import PatternDetection from './components/PatternDetection';
import * as stockAnalysis from './analysis/stockAnalysis';
import { demoStockData } from './data/demoData';

function App() {
  const [allData, setAllData] = useState(demoStockData);
  const [filteredData, setFilteredData] = useState(demoStockData);
  const [patterns, setPatterns] = useState(null);
  const [queryResults, setQueryResults] = useState(null);
  const [generatedCode, setGeneratedCode] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [isDemoData, setIsDemoData] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const rowsPerPage = 100;

  const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
  const genAI = API_KEY ? new GoogleGenAI({ apiKey: API_KEY }) : null;

  const handleDataLoaded = (data) => {
    setIsProcessing(true);
    // Use setTimeout to allow UI to update before heavy processing
    setTimeout(() => {
      const cleanedData = data.filter(row => row.Timestamp);
      setAllData(cleanedData);
      setFilteredData(cleanedData);
      setIsDemoData(false);
      setIsProcessing(false);
    }, 100);
  };

  const handleDateChange = (startDate, endDate) => {
    if (startDate && endDate) {
      const filtered = allData.filter(d => {
        const date = new Date(d.Timestamp);
        return date >= startDate && date <= endDate;
      });
      setFilteredData(filtered);
    }
  };

  const handlePatternsDetected = (detectedPatterns) => {
    setPatterns(detectedPatterns);
  };

  const handleQuery = async (query) => {
    if (!query || query.trim() === '') {
      setQueryResults({ summary: 'Please enter a query.', data: [] });
      return;
    }

    if (filteredData.length === 0) {
      setQueryResults({ summary: 'Please upload stock data first.', data: [] });
      return;
    }

    if (!genAI) {
      setQueryResults({ 
        summary: '❌ API key not configured.\n\n' +
                 'Please get a NEW API key from:\n' +
                 '🔗 https://aistudio.google.com/app/apikey\n\n' +
                 'Then update the .env file with:\n' +
                 'VITE_GEMINI_API_KEY=your_new_key_here', 
        data: [] 
      });
      return;
    }

    try {
      setGeneratedCode(''); // Clear previous code
      setIsExecuting(true);
      console.log('🤖 Sending query to Gemini AI...');
      
      // Get sample of data to show Gemini the structure
      const dataSample = filteredData.slice(0, 3).map(row => 
        `{ Timestamp: "${row.Timestamp}", Open: ${row.Open}, High: ${row.High}, Low: ${row.Low}, Close: ${row.Close}, Volume: ${row.Volume} }`
      ).join(',\n');

      const prompt = `You are a JavaScript code generator for stock data analysis.

**User's Question**: "${query}"

**Dataset Info**:
- Total records: ${filteredData.length}
- Columns: Timestamp, Open, High, Low, Close, Volume
- Sample data:
${dataSample}

**Your Task**: Generate ONLY executable JavaScript code that:
1. Analyzes the array called 'data' (with the structure shown above)
2. Filters/processes data to answer the user's question
3. Returns an object with two properties:
   - summary: A string with detailed findings (use \\n for line breaks)
   - data: An array of matching records (or empty array if not applicable)

**Example** for "How many stocks have opening price between 520 and 550?":
\`\`\`javascript
const result = data.filter(row => {
  const open = parseFloat(row.Open);
  return open >= 520 && open <= 550;
});
const avgOpen = result.length > 0 ? (result.reduce((sum, r) => sum + parseFloat(r.Open), 0) / result.length).toFixed(2) : 0;
const summary = \`Found \${result.length} records where opening price was between 520 and 550.\\nAverage Opening Price: ₹\${avgOpen}\\nPercentage: \${(result.length / data.length * 100).toFixed(2)}%\`;
({ summary, data: result });
\`\`\`

**Important**:
- Return ONLY the JavaScript code, nothing else
- Don't include explanations or markdown
- Use 'data' as the array variable name
- Always return the object: ({ summary, data: ... })
- Make summary informative with statistics
- Format numbers nicely (use toFixed, toLocaleString)

Generate the code now:`;

      const response = await genAI.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });
      
      const responseText = response.text;
      
      console.log('📥 Gemini Response:', responseText);

      // Extract code from markdown code blocks if present
      let code = responseText.trim();
      const codeMatch = responseText.match(/```(?:javascript|js)?\s*\n([\s\S]+?)\n```/);
      if (codeMatch) {
        code = codeMatch[1].trim();
      }

      // Remove any remaining markdown or extra text
      code = code.replace(/^```(?:javascript|js)?\s*\n?/gm, '').replace(/\n?```\s*$/gm, '');

      console.log('🔧 Extracted Code:', code);
      setGeneratedCode(code); // Display the generated code
      
      console.log('⚙️ Executing code...');

      // Execute the generated code safely
      const executeCode = new Function('data', `
        try {
          ${code}
          // Ensure we return the result with proper data
          if (typeof result !== 'undefined') return result;
          if (typeof filteredData !== 'undefined' && typeof summary !== 'undefined') {
            return { summary, data: filteredData };
          }
          if (typeof summary !== 'undefined') {
            // If only summary is defined, don't return all data
            return { summary, data: [] };
          }
          // Fallback
          return { summary: 'Query executed but no result returned', data: [] };
        } catch (error) {
          return { 
            summary: 'Error executing generated code: ' + error.message, 
            data: [] 
          };
        }
      `);

      const analysisResult = executeCode(filteredData);
      
      // Ensure analysisResult has proper structure
      if (!analysisResult || typeof analysisResult !== 'object') {
        throw new Error('Invalid result format from generated code');
      }
      
      // Make sure data is an array
      if (!Array.isArray(analysisResult.data)) {
        analysisResult.data = [];
      }
      
      console.log('✅ Success! Results:', analysisResult);
      console.log('📊 Filtered data count:', analysisResult.data.length);
      setQueryResults(analysisResult);
      setCurrentPage(1); // Reset to first page on new query
      setIsExecuting(false);

    } catch (error) {
      setIsExecuting(false);
      console.error('❌ Error:', error);
      
      let errorMessage = error.message;
      if (error.message.includes('404') || error.message.includes('not found')) {
        errorMessage = '❌ API Key Error!\n\n' +
                      'Your API key is invalid or expired.\n\n' +
                      'Get a NEW API key from:\n' +
                      '🔗 https://aistudio.google.com/app/apikey\n\n' +
                      'Steps:\n' +
                      '1. Visit the link above\n' +
                      '2. Sign in with Google\n' +
                      '3. Click "Create API Key"\n' +
                      '4. Copy the new key\n' +
                      '5. Update .env file: VITE_GEMINI_API_KEY=your_new_key\n' +
                      '6. Restart the server (npm run dev)';
      }
      
      setQueryResults({ 
        summary: errorMessage,
        data: [] 
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 text-gray-800 p-4">
      {/* Loading Overlay */}
      {isProcessing && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-2xl p-8 shadow-2xl max-w-md mx-4">
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mb-4"></div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Processing Data...</h3>
              <p className="text-gray-600 text-center">Please wait while we load your CSV file.</p>
            </div>
          </div>
        </div>
      )}
      
      <header className="text-center mb-8">
        <h1 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
          📊 Stock Analysis Dashboard
        </h1>
        <p className="text-gray-600 mt-2 text-sm md:text-base">AI-Powered Stock Market Analysis with Gemini</p>
      </header>
      <main className="container mx-auto max-w-7xl">
        {isDemoData && (
          <div className="mb-6 bg-gradient-to-r from-amber-100 to-amber-200 border-l-4 border-amber-500 p-4 rounded-lg shadow-md">
            <div className="flex items-center">
              <span className="text-2xl mr-3">🎨</span>
              <div>
                <p className="font-bold text-amber-900">Demo Mode Active</p>
                <p className="text-amber-800 text-sm">You're viewing sample stock data. Upload your own CSV file to analyze real data!</p>
              </div>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 mb-8">
          <div className="md:col-span-1">
            <FileUpload onDataLoaded={handleDataLoaded} />
          </div>
          <div className="md:col-span-2">
            <Stats data={filteredData} />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
          <div className="lg:col-span-1">
             <DateRangeSelector onDateChange={handleDateChange} />
          </div>
          <div className="lg:col-span-2">
            <StockChart data={filteredData} patterns={patterns} />
          </div>
        </div>
        <div className="mt-8">
          <GeminiAnalysis data={filteredData} />
        </div>
        <div className="mt-8">
          <NaturalLanguageQuery onQuery={handleQuery} />
        </div>
        
        {/* Code Display and Results */}
        {(generatedCode || queryResults) && (
          <div className="mt-8 space-y-6">
            {/* Generated Code Display - Collapsible */}
            {generatedCode && (
              <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4 md:p-6 rounded-xl shadow-2xl border border-gray-700">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-3 gap-2">
                  <h3 className="text-lg md:text-xl font-bold text-white flex items-center">
                    <span className="mr-2">🤖</span> Generated Code (Live)
                  </h3>
                  {isExecuting && (
                    <span className="text-yellow-400 text-sm animate-pulse flex items-center">
                      <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Executing...
                    </span>
                  )}
                </div>
                <div className="bg-gray-950 rounded-lg p-3 md:p-4 border border-green-900/30 shadow-inner">
                  <pre className="text-xs md:text-sm leading-relaxed overflow-x-auto max-h-64 md:max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-green-700 scrollbar-track-gray-800">
                    <code className="language-javascript block whitespace-pre">
                      {generatedCode.split('\n').map((line, index) => (
                        <div key={index} className="hover:bg-gray-800/50 px-1 md:px-2 -mx-1 md:-mx-2 transition-colors">
                          <span className="select-none text-gray-600 inline-block w-8 md:w-10 text-right mr-2 md:mr-4 text-xs">
                            {index + 1}
                          </span>
                          <span className="text-green-400 font-mono text-xs md:text-sm">
                            {line || ' '}
                          </span>
                        </div>
                      ))}
                    </code>
                  </pre>
                </div>
                <p className="text-gray-400 text-xs mt-2 flex items-center">
                  <svg className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  Dynamically generated by Gemini AI
                </p>
              </div>
            )}

            {/* Query Results */}
            {queryResults && (
              <div className="bg-gradient-to-br from-white via-blue-50 to-purple-50 p-4 md:p-6 rounded-2xl shadow-2xl border-2 border-blue-200">
                <h3 className="text-lg md:text-2xl font-bold mb-4 flex items-center bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  <span className="mr-2">📊</span> Execution Result
                </h3>
                
                {/* Summary Section */}
                <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-4 md:p-5 rounded-xl shadow-lg mb-4 md:mb-5">
                  <p className="whitespace-pre-line text-white font-semibold leading-relaxed text-sm md:text-lg">
                    {queryResults.summary}
                  </p>
                </div>
                
                {/* Data Table Section */}
                {queryResults.data && queryResults.data.length > 0 && (() => {
                  const totalPages = Math.ceil(queryResults.data.length / rowsPerPage);
                  const indexOfLastRow = currentPage * rowsPerPage;
                  const indexOfFirstRow = indexOfLastRow - rowsPerPage;
                  const currentRows = queryResults.data.slice(indexOfFirstRow, indexOfLastRow);
                  
                  return (
                    <div className="space-y-4">
                      <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-3 rounded-lg shadow-md">
                        <p className="text-white font-bold flex items-center justify-center text-base md:text-lg">
                          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                            <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                          </svg>
                          Found {queryResults.data.length} Matching Records 🎯
                        </p>
                      </div>
                      
                      <div className="max-h-[500px] overflow-y-auto rounded-xl border-2 border-blue-300 shadow-xl scrollbar-thin scrollbar-thumb-blue-500 scrollbar-track-gray-100">
                        <table className="min-w-full divide-y divide-gray-300 bg-white">
                          <thead className="bg-gradient-to-r from-blue-600 to-purple-600 sticky top-0 z-10">
                            <tr>
                              {Object.keys(queryResults.data[0]).map((key) => (
                                <th key={key} className="px-4 py-3 text-left text-xs md:text-sm font-bold text-white uppercase tracking-wider">
                                  {key}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {currentRows.map((row, index) => (
                              <tr key={index} className="hover:bg-blue-50 transition-colors duration-150">
                                {Object.values(row).map((value, i) => (
                                  <td key={i} className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 font-medium">
                                    {typeof value === 'number' ? value.toLocaleString() : value.toString()}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      
                      {/* Pagination Controls */}
                      {queryResults.data.length > rowsPerPage && (
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl shadow-md">
                          <div className="text-sm text-gray-700 font-medium">
                            Showing <span className="font-bold text-blue-600">{indexOfFirstRow + 1}</span> to{' '}
                            <span className="font-bold text-blue-600">{Math.min(indexOfLastRow, queryResults.data.length)}</span> of{' '}
                            <span className="font-bold text-purple-600">{queryResults.data.length}</span> records
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                              disabled={currentPage === 1}
                              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200 ${
                                currentPage === 1
                                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                  : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 shadow-md hover:shadow-lg transform hover:scale-105'
                              }`}
                            >
                              ← Previous
                            </button>
                            <span className="px-4 py-2 bg-gradient-to-r from-blue-100 to-purple-100 rounded-lg shadow-sm font-bold text-gray-700 border border-blue-300">
                              {currentPage} / {totalPages}
                            </span>
                            <button
                              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                              disabled={currentPage === totalPages}
                              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200 ${
                                currentPage === totalPages
                                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                  : 'bg-gradient-to-r from-purple-500 to-purple-600 text-white hover:from-purple-600 hover:to-purple-700 shadow-md hover:shadow-lg transform hover:scale-105'
                              }`}
                            >
                              Next →
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
                
                {/* No Data Message */}
                {(!queryResults.data || queryResults.data.length === 0) && (
                  <div className="bg-gray-100 p-6 rounded-xl text-center">
                    <p className="text-gray-500 text-lg">📭 No matching data found</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <PatternDetection data={filteredData} onPatternsDetected={handlePatternsDetected} />
        <div className="mt-8">
          <DataTable data={filteredData} />
        </div>
      </main>
    </div>
  );
}

export default App;
