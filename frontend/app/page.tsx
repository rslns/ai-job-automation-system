'use client';
import { useState } from 'react';

export default function Home() {
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState('');

  const extractTextFromPDF = async (file: File): Promise<string> => {
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items.map((item: any) => item.str).join(' ');
      fullText += pageText + '\n';
    }
    return fullText;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      alert('Please upload a PDF file');
      return;
    }
    setFileName(file.name);
    setLoading(true);
    try {
      const text = await extractTextFromPDF(file);
      setResumeText(text);
    } catch (error) {
      console.error('PDF Error:', error);
      alert('Error reading PDF. Please try again.');
    }
    setLoading(false);
  };

  const analyzeResume = async () => {
    if (!resumeText || !jobDescription) {
      alert('Please upload a resume and enter a job description');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5678/webhook/analyze-job', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: resumeText, jobUrl: jobDescription }),
      });
      const data = await response.json();
      setResult(data);
    } catch (error) {
      alert('Error connecting to backend. Make sure n8n is running.');
    }
    setLoading(false);
  };

const getATSScore = () => {
    if (!result) return null;
    try {
      const content = result?.result || '';
      const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/) ||
                        content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[1] || jsonMatch[0]);
        return parsed;
      }
    } catch (e) {}
    return null;
  };

  const parsed = getATSScore();

  return (
    <main className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-2 text-blue-400">
          AI Job Application Analyzer
        </h1>
        <p className="text-center text-gray-400 mb-10">
          Upload your resume and paste a job description to get your ATS score, missing keywords, and a tailored cover letter.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* PDF Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Upload Resume (PDF)
            </label>
            <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-gray-600 rounded-lg cursor-pointer hover:border-blue-500 transition-colors bg-gray-900">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <svg className="w-12 h-12 mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                {fileName ? (
                  <p className="text-blue-400 font-medium">{fileName}</p>
                ) : (
                  <>
                    <p className="text-gray-400">Click to upload your resume</p>
                    <p className="text-gray-500 text-sm mt-1">PDF only</p>
                  </>
                )}
              </div>
              <input
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
            {resumeText && (
              <p className="text-green-400 text-sm mt-2">
                ✓ Resume text extracted ({resumeText.length} characters)
              </p>
            )}
          </div>

          {/* Job Description */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Job Description
            </label>
            <textarea
              className="w-full h-64 bg-gray-900 border border-gray-700 rounded-lg p-4 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
              placeholder="Paste the job description here..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
            />
          </div>
        </div>

        <button
          onClick={analyzeResume}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 text-white font-bold py-4 rounded-lg text-lg transition-colors"
        >
          {loading ? 'Analyzing...' : 'Analyze My Resume'}
        </button>

        {/* Results */}
        {parsed && (
          <div className="mt-10 space-y-6">
            {/* ATS Score */}
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <h2 className="text-xl font-bold mb-4 text-blue-400">ATS Score</h2>
              <div className="flex items-center gap-4">
                <div className="text-5xl font-bold text-white">
                  {typeof parsed.ats_score === 'number' 
                    ? `${Math.round(parsed.ats_score * 100)}%`
                    : parsed['ATS Score'] || 'N/A'}
                </div>
                <div className="text-gray-400">match with the job description</div>
              </div>
            </div>

            {/* Missing Keywords */}
            {(parsed.missing_keywords || parsed['Missing Keywords']) && (
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
                <h2 className="text-xl font-bold mb-4 text-red-400">Missing Keywords</h2>
                <div className="flex flex-wrap gap-2">
                  {(parsed.missing_keywords || parsed['Missing Keywords']).map((kw: string, i: number) => (
                    <span key={i} className="bg-red-900 text-red-300 px-3 py-1 rounded-full text-sm">
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Improvements */}
            {(parsed.improvements || parsed['Resume Improvements']) && (
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
                <h2 className="text-xl font-bold mb-4 text-yellow-400">Resume Improvements</h2>
                <ul className="space-y-2">
                  {(parsed.improvements || parsed['Resume Improvements']).map((imp: any, i: number) => (
                    <li key={i} className="flex gap-2 text-gray-300">
                      <span className="text-yellow-400">→</span>
                      {typeof imp === 'string' ? imp : imp.improvement || JSON.stringify(imp)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Cover Letter */}
            {(parsed.cover_letter || parsed['Cover Letter']) && (
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
                <h2 className="text-xl font-bold mb-4 text-green-400">Cover Letter</h2>
                <div className="text-gray-300 whitespace-pre-wrap">
                  {typeof (parsed.cover_letter || parsed['Cover Letter']) === 'string'
                    ? (parsed.cover_letter || parsed['Cover Letter'])
                    : JSON.stringify(parsed.cover_letter || parsed['Cover Letter'], null, 2)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Raw result fallback */}
        {result && !parsed && (
          <div className="mt-8">
            <pre className="bg-gray-900 border border-gray-700 rounded-lg p-6 overflow-auto text-sm text-green-400">
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </main>
  );
}