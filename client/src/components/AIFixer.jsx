import { useState } from 'react';

export default function AIFixer({ alert, websiteId }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const generateFix = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    setCopied(false);

    try {
      const res = await fetch('/api/autofix/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alert, websiteId }),
      });

      if (!res.ok) {
        throw new Error('Failed to generate fix.');
      }

      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (result?.codeSnippet) {
      navigator.clipboard.writeText(result.codeSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!result && !loading && !error) {
    return (
      <button
        onClick={generateFix}
        className="mt-3 px-3 py-1.5 bg-violet-600/20 hover:bg-violet-600/40 text-violet-300 text-xs font-semibold rounded transition"
      >
        ✨ Auto-Fix with AI
      </button>
    );
  }

  return (
    <div className="mt-4 p-3 rounded bg-slate-900 border border-slate-700">
      {loading ? (
        <div className="flex items-center gap-2 text-violet-400 text-sm">
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Generating code fix...
        </div>
      ) : error ? (
        <div className="text-red-400 text-sm flex justify-between items-center">
          <span>{error}</span>
          <button onClick={generateFix} className="text-xs underline hover:text-red-300">Retry</button>
        </div>
      ) : result ? (
        <div className="space-y-3 animate-fade-in text-slate-300">
          <p className="text-sm border-b border-slate-700 pb-2">{result.explanation}</p>
          <div className="relative group">
            <pre className="text-xs font-mono p-3 bg-slate-950 rounded overflow-x-auto text-slate-300">
              <code>{result.codeSnippet}</code>
            </pre>
            <button
              onClick={handleCopy}
              className="absolute top-2 right-2 p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded opacity-0 group-hover:opacity-100 transition shadow"
              title="Copy code"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
