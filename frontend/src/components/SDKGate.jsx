import React, { useState } from 'react';
import { Code2, Copy, Check, ArrowRight, AlertTriangle, Zap, ExternalLink, Terminal, Loader2, XCircle, RefreshCw, Radio } from 'lucide-react';
import axios from 'axios';

const SDK_KEY = 'pulsetrack_sdk_installed';

export const isSdkInstalled = () => localStorage.getItem(SDK_KEY) === 'true';
export const markSdkInstalled = () => localStorage.setItem(SDK_KEY, 'true');

// Verification states
const STATE = {
  IDLE: 'idle',          // Default — waiting for user to click
  CHECKING: 'checking',  // Calling the verify endpoint
  FAILED: 'failed',      // No events found — snippet not detected
  ERROR: 'error',        // Network / server error during check
};

const SDKGate = ({ projectKey, projectName, projectId, onConfirm }) => {
    const [copied, setCopied] = useState(false);
    const [tab, setTab] = useState('npm');
    const [verifyState, setVerifyState] = useState(STATE.IDLE);
    const [eventCount, setEventCount] = useState(0);
    const [retryCount, setRetryCount] = useState(0);

    const publicKey = projectKey || 'YOUR_PUBLIC_KEY';
    // Use projectId OR publicKey as fallback for the mock demo project
    const checkId = projectId || publicKey;

    const snippets = {
        npm: `// 1. Import the local SDK in your app entry point (e.g. main.js, _app.js)
import { analytics } from './sdk/analytics';

// 2. Initialize it
analytics.init('${publicKey}');

// 3. Track your first event to verify
analytics.track('page_view', { source: 'organic' });`,

        script: `<!-- Add this before </head> in your HTML -->
<script>
  (function(w,d,s,l,i){
    w[l]=w[l]||[];
    var f=d.getElementsByTagName(s)[0];
    var j=d.createElement(s);
    j.async=true;
    j.src='https://cdn.pulsetrack.io/sdk.min.js';
    j.setAttribute('data-key', i);
    f.parentNode.insertBefore(j,f);
  })(window,document,'script','PulseTrack','${publicKey}');
  // Call this after the script loads:
  // PulseTrack.track('page_view');
</script>`,

        react: `// In your React app root (e.g. App.jsx or main.jsx)
import { useEffect } from 'react';
import { analytics } from './sdk/analytics';

function App() {
  useEffect(() => {
    analytics.init('${publicKey}');
    // This event is what we detect to verify installation:
    analytics.track('page_view');
  }, []);

  return <YourApp />;
}`,
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(snippets[tab]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleVerifyAndOpen = async () => {
        setVerifyState(STATE.CHECKING);
        try {
            const res = await axios.get(`/api/v1/analytics/verify-sdk?project_id=${encodeURIComponent(checkId)}`, { headers: getAuthHeader() });
            const { verified, event_count } = res.data;
            setEventCount(event_count || 0);

            if (verified) {
                markSdkInstalled();
                onConfirm();
            } else {
                setVerifyState(STATE.FAILED);
                setRetryCount(c => c + 1);
            }
        } catch (err) {
            console.error('[SDKGate] Verification error:', err);
            setVerifyState(STATE.ERROR);
        }
    };

    const handleRetry = () => {
        setVerifyState(STATE.IDLE);
    };

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto"
            style={{ background: 'rgba(2, 6, 23, 0.97)', backdropFilter: 'blur(24px)' }}>

            {/* Ambient glow */}
            <div className="fixed top-1/4 left-1/4 w-[600px] h-[600px] rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)' }} />
            <div className="fixed bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.05) 0%, transparent 70%)' }} />

            <div className="relative min-h-full flex flex-col items-center justify-center px-4 py-12">
                <div className="w-full max-w-2xl mx-auto">

                    {/* Top status badge */}
                    <div className="flex items-center justify-center mb-8">
                        {verifyState === STATE.CHECKING ? (
                            <div className="flex items-center gap-3 px-5 py-2.5 rounded-full border"
                                style={{ background: 'rgba(59,130,246,0.08)', borderColor: 'rgba(59,130,246,0.3)' }}>
                                <Loader2 size={14} className="text-blue-400 animate-spin" />
                                <span className="text-xs font-bold uppercase tracking-widest text-blue-400">
                                    Checking SDK Connection...
                                </span>
                            </div>
                        ) : verifyState === STATE.FAILED ? (
                            <div className="flex items-center gap-3 px-5 py-2.5 rounded-full border"
                                style={{ background: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.35)' }}>
                                <XCircle size={14} className="text-red-400" />
                                <span className="text-xs font-bold uppercase tracking-widest text-red-400">
                                    No Events Received — Snippet Not Detected
                                </span>
                            </div>
                        ) : verifyState === STATE.ERROR ? (
                            <div className="flex items-center gap-3 px-5 py-2.5 rounded-full border"
                                style={{ background: 'rgba(245,158,11,0.08)', borderColor: 'rgba(245,158,11,0.3)' }}>
                                <AlertTriangle size={14} className="text-amber-400 animate-pulse" />
                                <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                                    Verification Failed — Check Your Connection
                                </span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-3 px-5 py-2.5 rounded-full border"
                                style={{ background: 'rgba(239,68,68,0.08)', borderColor: 'rgba(239,68,68,0.25)' }}>
                                <AlertTriangle size={16} className="text-red-400 animate-pulse" />
                                <span className="text-xs font-bold uppercase tracking-widest text-red-400">
                                    SDK Not Detected
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Main card */}
                    <div className="rounded-3xl border p-8 transition-all duration-300"
                        style={{
                            background: 'rgba(10,15,29,0.85)',
                            borderColor: verifyState === STATE.FAILED ? 'rgba(239,68,68,0.25)' : verifyState === STATE.ERROR ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.06)',
                            boxShadow: '0 40px 80px rgba(0,0,0,0.6)'
                        }}>

                        {/* Title */}
                        <div className="text-center mb-8">
                            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5 border transition-all duration-300"
                                style={{
                                    background: verifyState === STATE.FAILED ? 'rgba(239,68,68,0.1)' : 'rgba(59,130,246,0.1)',
                                    borderColor: verifyState === STATE.FAILED ? 'rgba(239,68,68,0.25)' : 'rgba(59,130,246,0.2)',
                                }}>
                                {verifyState === STATE.CHECKING
                                    ? <Loader2 size={28} className="text-blue-400 animate-spin" />
                                    : verifyState === STATE.FAILED
                                    ? <XCircle size={28} className="text-red-400" />
                                    : <Code2 size={28} className="text-blue-400" />
                                }
                            </div>
                            <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>
                                {verifyState === STATE.FAILED ? 'Snippet Not Found' : verifyState === STATE.CHECKING ? 'Verifying Connection...' : 'Install the PulseTrack SDK'}
                            </h1>
                            <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                {verifyState === STATE.FAILED
                                    ? <>We checked your project <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{projectName || 'Demo Project'}</span> but found <span className="font-bold text-red-400">0 events</span>. Make sure you've pasted the snippet and triggered at least one event.</>
                                    : verifyState === STATE.CHECKING
                                    ? 'Pinging your project for incoming events. This takes just a second...'
                                    : <>Add the tracking snippet to{' '}<span className="font-bold" style={{ color: 'var(--text-primary)' }}>{projectName || 'your website'}</span>{' '}to unlock the dashboard.</>
                                }
                            </p>
                        </div>

                        {/* Warning block — shown only when verification fails */}
                        {verifyState === STATE.FAILED && (
                            <div className="rounded-2xl border p-5 mb-6 animate-in slide-in-from-top-2 duration-300"
                                style={{ background: 'rgba(239,68,68,0.06)', borderColor: 'rgba(239,68,68,0.2)' }}>
                                <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                                        style={{ background: 'rgba(239,68,68,0.12)' }}>
                                        <XCircle size={16} className="text-red-400" />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-sm font-bold text-red-400 mb-2">
                                            No events detected for this project
                                        </p>
                                        <p className="text-xs leading-relaxed mb-3" style={{ color: 'var(--text-secondary)' }}>
                                            The dashboard requires at least <span className="font-bold" style={{ color: 'var(--text-primary)' }}>1 event</span> to be received before you can proceed. Please:
                                        </p>
                                        <ol className="text-xs space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
                                            <li className="flex items-start gap-2">
                                                <span className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black shrink-0 mt-0.5"
                                                    style={{ background: 'rgba(239,68,68,0.2)', color: '#f87171' }}>1</span>
                                                Copy the snippet below using the <span className="font-bold text-white mx-1">Copy</span> button
                                            </li>
                                            <li className="flex items-start gap-2">
                                                <span className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black shrink-0 mt-0.5"
                                                    style={{ background: 'rgba(239,68,68,0.2)', color: '#f87171' }}>2</span>
                                                Paste it into your app's entry file and call <code className="font-mono text-blue-400">analytics.track('page_view')</code>
                                            </li>
                                            <li className="flex items-start gap-2">
                                                <span className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black shrink-0 mt-0.5"
                                                    style={{ background: 'rgba(239,68,68,0.2)', color: '#f87171' }}>3</span>
                                                Load your app once so an event is sent, then click <span className="font-bold text-white mx-1">Verify Again</span> below
                                            </li>
                                        </ol>
                                        {retryCount > 0 && (
                                            <p className="text-[10px] mt-3 font-bold uppercase tracking-wider" style={{ color: 'rgba(239,68,68,0.6)' }}>
                                                Verification attempted {retryCount} time{retryCount > 1 ? 's' : ''} — still no events found
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Error block */}
                        {verifyState === STATE.ERROR && (
                            <div className="rounded-2xl border p-5 mb-6 animate-in slide-in-from-top-2 duration-300"
                                style={{ background: 'rgba(245,158,11,0.06)', borderColor: 'rgba(245,158,11,0.2)' }}>
                                <div className="flex items-center gap-3">
                                    <AlertTriangle size={16} className="text-amber-400 shrink-0" />
                                    <div>
                                        <p className="text-sm font-bold text-amber-400">Server unreachable</p>
                                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                                            Could not connect to the PulseTrack backend. Make sure the server is running on port 5000.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Steps indicator */}
                        <div className="grid grid-cols-3 gap-3 mb-7">
                            {[
                                { n: '1', label: 'Copy Snippet' },
                                { n: '2', label: 'Add to Your App' },
                                { n: '3', label: 'Verify & Unlock' },
                            ].map((s, i) => (
                                <div key={i} className="flex flex-col items-center gap-2 p-3 rounded-xl border text-center transition-all"
                                    style={{
                                        background: verifyState === STATE.FAILED && i === 2 ? 'rgba(239,68,68,0.06)' : 'rgba(255,255,255,0.02)',
                                        borderColor: verifyState === STATE.FAILED && i === 2 ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.05)'
                                    }}>
                                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black"
                                        style={{
                                            background: verifyState === STATE.FAILED && i === 2 ? 'rgba(239,68,68,0.15)' : 'rgba(59,130,246,0.15)',
                                            color: verifyState === STATE.FAILED && i === 2 ? '#f87171' : 'var(--accent-primary)'
                                        }}>
                                        {s.n}
                                    </div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider"
                                        style={{ color: 'var(--text-secondary)' }}>{s.label}</span>
                                </div>
                            ))}
                        </div>

                        {/* Tab switcher */}
                        <div className="flex rounded-xl p-1 mb-4 gap-1"
                            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                            {[
                                { id: 'npm', label: 'NPM / ESM' },
                                { id: 'script', label: 'Script Tag' },
                                { id: 'react', label: 'React' },
                            ].map(t => (
                                <button key={t.id} onClick={() => setTab(t.id)}
                                    className="flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all"
                                    style={{
                                        background: tab === t.id ? 'rgba(59,130,246,0.15)' : 'transparent',
                                        color: tab === t.id ? 'var(--accent-primary)' : 'var(--text-tertiary)',
                                        border: tab === t.id ? '1px solid rgba(59,130,246,0.25)' : '1px solid transparent',
                                    }}>
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        {/* Code block */}
                        <div className="relative rounded-2xl overflow-hidden mb-6">
                            <div className="flex items-center gap-2 px-4 py-2.5 border-b"
                                style={{ background: 'rgba(2,6,23,0.9)', borderColor: 'rgba(255,255,255,0.06)' }}>
                                <Terminal size={12} style={{ color: 'var(--text-tertiary)' }} />
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest"
                                    style={{ color: 'var(--text-tertiary)' }}>
                                    {tab === 'npm' ? 'terminal / your-app.js' : tab === 'script' ? 'index.html' : 'App.jsx'}
                                </span>
                                <button onClick={handleCopy}
                                    className="ml-auto flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all"
                                    style={{
                                        background: copied ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.05)',
                                        color: copied ? '#22c55e' : 'var(--text-secondary)',
                                        border: `1px solid ${copied ? 'rgba(34,197,94,0.3)' : 'rgba(255,255,255,0.08)'}`,
                                    }}>
                                    {copied ? <Check size={11} /> : <Copy size={11} />}
                                    {copied ? 'Copied!' : 'Copy'}
                                </button>
                            </div>
                            <pre className="text-xs font-mono leading-relaxed p-5 overflow-x-auto"
                                style={{ background: 'rgba(2,6,23,0.95)', color: '#94a3b8', maxHeight: '220px' }}>
                                <code>{snippets[tab]}</code>
                            </pre>
                        </div>

                        {/* Public key callout */}
                        <div className="flex items-center gap-3 px-4 py-3 rounded-xl mb-6 border"
                            style={{ background: 'rgba(59,130,246,0.05)', borderColor: 'rgba(59,130,246,0.12)' }}>
                            <Zap size={14} className="text-blue-400 shrink-0" />
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>Your Public Key</p>
                                <p className="text-xs font-mono mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>{publicKey}</p>
                            </div>
                            <button onClick={() => navigator.clipboard.writeText(publicKey)}
                                className="p-1.5 rounded-lg transition-all shrink-0"
                                style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-tertiary)' }}>
                                <Copy size={11} />
                            </button>
                        </div>

                        {/* Primary CTA */}
                        {verifyState === STATE.FAILED || verifyState === STATE.ERROR ? (
                            <div className="space-y-3">
                                {/* Retry button */}
                                <button onClick={handleVerifyAndOpen}
                                    className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all hover:scale-[1.02] active:scale-[0.99]"
                                    style={{ background: verifyState === STATE.FAILED ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)', color: verifyState === STATE.FAILED ? '#f87171' : '#fbbf24', border: `1px solid ${verifyState === STATE.FAILED ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.3)'}` }}>
                                    <RefreshCw size={16} />
                                    Verify Again
                                    <Radio size={16} />
                                </button>
                                {/* Back to instructions */}
                                <button onClick={handleRetry}
                                    className="w-full py-3 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all hover:opacity-80"
                                    style={{ background: 'rgba(255,255,255,0.03)', color: 'var(--text-tertiary)', border: '1px solid rgba(255,255,255,0.07)' }}>
                                    ← Back to Instructions
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={handleVerifyAndOpen}
                                disabled={verifyState === STATE.CHECKING}
                                className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all hover:scale-[1.02] active:scale-[0.99] disabled:opacity-60 disabled:scale-100 disabled:cursor-not-allowed"
                                style={{ background: 'var(--accent-primary)', color: '#fff', boxShadow: '0 8px 32px rgba(59,130,246,0.3)' }}>
                                {verifyState === STATE.CHECKING ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin" />
                                        Verifying SDK Connection...
                                    </>
                                ) : (
                                    <>
                                        <Check size={18} />
                                        I've Added the Snippet — Verify & Open Dashboard
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        )}

                        <p className="text-center text-[10px] mt-4 font-medium uppercase tracking-widest"
                            style={{ color: 'var(--text-tertiary)' }}>
                            {verifyState === STATE.FAILED
                                ? 'Dashboard unlocks only after a live event is detected'
                                : 'We verify your installation by checking for received events'
                            }
                        </p>
                    </div>

                    {/* Docs link */}
                    <div className="flex items-center justify-center gap-2 mt-6">
                        <a href="#" className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider transition-all hover:opacity-80"
                            style={{ color: 'var(--text-tertiary)' }}>
                            <ExternalLink size={12} />
                            View Full SDK Documentation
                        </a>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default SDKGate;
