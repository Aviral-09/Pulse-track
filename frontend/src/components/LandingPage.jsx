import React, { useEffect, useState, useRef, useCallback, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { analytics } from '../sdk/analytics';
import { 
    ArrowRight, 
    Shield, 
    Zap, 
    Sparkles, 
    Cloud, 
    Search,
    ChevronDown,
    Code,
    CheckCircle,
    Terminal,
    Server,
    TrendingUp,
    Database,
    Activity,
    Cpu,
    Layers,
    Globe,
    Linkedin,
    Mail,
    Github
} from 'lucide-react';
import ShinyText from './ShinyText';
import TrueFocus from './TrueFocus';
import TargetCursor from './TargetCursor';
import DocsView from './DocsView';
const LaserFlow = lazy(() => import('./LaserFlow'));
const NeuralNetwork3D = lazy(() => import('./NeuralNetwork3D'));

export default function LandingPage() {
    const navigate = useNavigate();
    const [faqOpen, setFaqOpen] = useState({});
    const [showDocs, setShowDocs] = useState(false);

    // New states for interactive components
    const [sdkTab, setSdkTab] = useState('typescript');
    const [isCopied, setIsCopied] = useState(false);
    
    // Sandbox states (Hero Sandbox)
    const [sandboxTab, setSandboxTab] = useState('typescript');
    const [sandboxLogs, setSandboxLogs] = useState([
        { id: 1, type: 'info', text: 'SDK initialized with public key pk_live_pulse100' },
        { id: 2, type: 'info', text: 'Ready to capture event stream...' }
    ]);
    const [isSandboxSending, setIsSandboxSending] = useState(false);
    const [pulseActive, setPulseActive] = useState(false);
    const sandboxLogsEndRef = useRef(null);

    // Ingestion & Cost Calculator States
    const [mau, setMau] = useState(50000);
    const [eventsPerUser, setEventsPerUser] = useState(50);

    // Live Event Ingestion Ticker States
    const [isStreamPlaying, setIsStreamPlaying] = useState(true);
    const [liveEvents, setLiveEvents] = useState([
        { id: 1, type: 'page_view', details: '/docs', iden: 'usr_83n1', latency: '12ms', time: 'Just now' },
        { id: 2, type: 'click', details: 'btn_get_started', iden: 'usr_92f3', latency: '18ms', time: '2s ago' },
        { id: 3, type: 'page_view', details: '/pricing', iden: 'usr_02s1', latency: '9ms', time: '5s ago' },
        { id: 4, type: 'signup_initiated', details: 'step: 1', iden: 'usr_12e9', latency: '15ms', time: '8s ago' }
    ]);

    useEffect(() => {
        document.documentElement.classList.add('dark');
        if (!analytics.projectId) {
            console.log('[Analytics] Landing page view skipped - SDK not initialized');
            return;
        }
        analytics.track('page_view', { page_type: 'landing' });
    }, []);

    // Auto-scroll sandbox logs to bottom when new entries arrive
    useEffect(() => {
        sandboxLogsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [sandboxLogs]);

    useEffect(() => {
        if (!isStreamPlaying) return;

        const eventTypes = [
            { type: 'page_view', details: ['/docs', '/pricing', '/dashboard', '/features', '/about', '/blog'] },
            { type: 'click', details: ['btn_launch_dashboard', 'btn_get_started', 'link_docs', 'btn_cta_start'] },
            { type: 'signup', details: ['plan: free', 'plan: pro', 'plan: enterprise'] },
            { type: 'checkout_completed', details: ['amount: $29', 'amount: $99'] },
            { type: 'custom_event', details: ['onboarding_completed', 'integration_checked', 'api_key_rotated'] }
        ];

        const interval = setInterval(() => {
            const randomEventGroup = eventTypes[Math.floor(Math.random() * eventTypes.length)];
            const randomDetail = randomEventGroup.details[Math.floor(Math.random() * randomEventGroup.details.length)];
            const randomId = 'usr_' + Math.random().toString(36).substring(2, 6);
            const randomLatency = Math.floor(Math.random() * 25 + 5) + 'ms';

            const newEvent = {
                id: Date.now(),
                type: randomEventGroup.type,
                details: randomDetail,
                iden: randomId,
                latency: randomLatency,
                time: 'Just now'
            };

            setLiveEvents(prev => {
                const updated = prev.map(ev => {
                    if (ev.time === 'Just now') return { ...ev, time: '2s ago' };
                    if (ev.time === '2s ago') return { ...ev, time: '5s ago' };
                    if (ev.time === '5s ago') return { ...ev, time: '8s ago' };
                    return { ...ev, time: '12s ago' };
                });
                return [newEvent, ...updated.slice(0, 4)];
            });
        }, 2200);

        return () => clearInterval(interval);
    }, [isStreamPlaying]);

    const handleTriggerSandboxEvent = () => {
        if (isSandboxSending) return;
        setIsSandboxSending(true);
        setPulseActive(true);

        const timestamp = new Date().toTimeString().split(' ')[0];
        const newLog1 = {
            id: Date.now(),
            type: 'send',
            text: `${timestamp} [SDK] Tracking event 'button_click' { target: 'launch_demo' }`
        };

        setSandboxLogs(prev => [...prev, newLog1].slice(-8));

        setTimeout(() => {
            const timestamp2 = new Date().toTimeString().split(' ')[0];
            const newLog2 = {
                id: Date.now() + 1,
                type: 'success',
                text: `${timestamp2} [API] POST /v1/track - 200 OK (8ms)`
            };
            // Cap logs at 8 entries to prevent unbounded accumulation
            setSandboxLogs(prev => [...prev, newLog2].slice(-8));
            setIsSandboxSending(false);
            setPulseActive(false);

            const newEvent = {
                id: Date.now() + 2,
                type: 'click',
                details: 'btn_launch_demo (sandbox)',
                iden: 'usr_sandbox',
                latency: '8ms',
                time: 'Just now'
            };
            setLiveEvents(prev => [newEvent, ...prev.slice(0, 4)]);
        }, 800);
    };

    const handleCardMouseMove = useCallback((e) => {
        const card = e.currentTarget;
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
    }, []);

    const toggleFaq = useCallback((id) => {
        setFaqOpen(prev => ({ ...prev, [id]: !prev[id] }));
    }, []);

    // 3D Parallax effect for the dashboard card
    const cardRef = useRef(null);
    const handleMouseMove = useCallback((e) => {
        const card = cardRef.current;
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateX = (y - centerY) / 20;
        const rotateY = (centerX - x) / 20;
        card.style.transform = `perspective(2000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    }, []);
    
    const handleMouseLeave = useCallback(() => {
        const card = cardRef.current;
        if (!card) return;
        card.style.transform = `perspective(2000px) rotateX(0deg) rotateY(0deg)`;
    }, []);

    return (
        <div className="bg-[#020617] text-white min-h-screen" style={{ fontFamily: "'Satoshi', sans-serif" }}>
            <TargetCursor spinDuration={3} hideDefaultCursor={true} parallaxOn={true} />
            
            {/* 1. Floating Navigation */}
            <div className="fixed top-6 left-1/2 -translate-x-1/2 bg-[#0A0E17]/80 backdrop-blur-xl border border-white/5 rounded-full px-6 py-3 flex items-center space-x-4 md:space-x-8 z-50 shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
                <div 
                    onClick={() => { setShowDocs(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className="flex items-center space-x-2 cursor-pointer cursor-target"
                >
                    <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                    <span className="font-extrabold tracking-tight uppercase text-sm text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>PulseTrack</span>
                </div>
                <nav className="flex items-center space-x-4 md:space-x-6 text-xs font-medium text-slate-400">
                    <button 
                        onClick={() => { setShowDocs(false); setTimeout(() => { document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' }); }, 100); }} 
                        className="hidden md:inline-block hover:text-white transition-colors cursor-target"
                    >
                        Features
                    </button>
                    <button 
                        onClick={() => { setShowDocs(false); setTimeout(() => { document.getElementById('architecture')?.scrollIntoView({ behavior: 'smooth' }); }, 100); }} 
                        className="hidden md:inline-block hover:text-white transition-colors cursor-target"
                    >
                        Architecture
                    </button>
                    <button 
                        onClick={() => { setShowDocs(false); setTimeout(() => { document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' }); }, 100); }} 
                        className="hidden md:inline-block hover:text-white transition-colors cursor-target"
                    >
                        FAQ
                    </button>
                    <button 
                        onClick={() => { setShowDocs(true); }} 
                        className={`hover:text-white transition-colors cursor-target ${showDocs ? 'text-white font-bold' : ''}`}
                    >
                        Docs
                    </button>
                </nav>
                <button 
                    onClick={() => navigate('/dashboard')}
                    className="cursor-target bg-white text-[#020617] text-xs font-bold px-4 py-1.5 rounded-full hover:bg-slate-200 transition-colors"
                >
                    GET STARTED
                </button>
            </div>

            {showDocs ? (
                <div className="pt-28 pb-12 px-4 md:px-8 max-w-7xl mx-auto z-10 relative min-h-[calc(100vh-112px)] flex flex-col w-full">
                    <div className="bg-[#0A0E17]/50 backdrop-blur-2xl border border-white/5 rounded-3xl overflow-hidden flex-1 flex shadow-[0_20px_50px_rgba(0,0,0,0.8)]">
                        <DocsView />
                    </div>
                </div>
            ) : (
                <>
                    {/* 2. Hero Section with Portal Effect */}
            <section className="relative px-4 pt-48 pb-12 md:pt-52 md:pb-16 lg:pt-60 lg:pb-24 overflow-hidden">
                
                {/* Grid Background */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none z-0"></div>
                
                {/* Centered Glow */}
                <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-blue-600/10 to-purple-600/5 blur-[120px] rounded-full pointer-events-none z-0"></div>
                
                <div className="relative z-10 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mt-16 md:mt-20 lg:mt-24">
                    {/* Left Column (Content) */}
                    <div className="lg:col-span-7 flex flex-col items-start text-left space-y-6">
                        {/* Heading */}
                        <h1 className="font-extrabold text-4xl sm:text-5xl md:text-6xl lg:text-[68px] xl:text-[72px] tracking-tight leading-[1.1]" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
                            Understand <br />
                            <ShinyText text="your product's" color="#ffffff" shineColor="#3b82f6" speed={3.5} /> <br />
                            <span className="text-white">pulse in real-time.</span>
                        </h1>

                        {/* Paragraph */}
                        <p className="text-slate-400 text-base md:text-lg max-w-xl leading-relaxed">
                            Drop our lightweight SDK in and get instant insights. High performance, zero-bloat, open-source event analytics built for modern web MVPs.
                        </p>

                        {/* Buttons */}
                        <div className="flex flex-col sm:flex-row items-center space-y-3 sm:space-y-0 sm:space-x-4 pt-4 w-full sm:w-auto">
                            <button 
                                onClick={() => navigate('/dashboard')}
                                className="cursor-target w-full sm:w-auto bg-white text-[#020617] font-bold px-8 py-4 rounded-full hover:bg-slate-200 transition-all flex items-center justify-center space-x-2 shadow-[0_0_20px_rgba(255,255,255,0.15)] hover:shadow-[0_0_30px_rgba(255,255,255,0.3)]"
                            >
                                <span>Launch Dashboard</span>
                                <ArrowRight size={16} />
                            </button>
                            <a 
                                href="#architecture"
                                className="cursor-target w-full sm:w-auto bg-white/5 backdrop-blur-xl border border-white/10 text-white font-bold px-8 py-4 rounded-full hover:bg-white/10 transition-all text-center"
                            >
                                Explore Tech Stack
                            </a>
                        </div>
                    </div>

                    {/* Right Column (Interactive Sandbox + LaserFlow background) */}
                    <div className="lg:col-span-5 relative w-full h-[500px] flex items-center justify-center">
                        {/* Laser Flow Effect Container */}
                        <div className="absolute inset-0 w-full h-full pointer-events-none rounded-3xl overflow-hidden z-0">
                            <div className="absolute inset-0 opacity-80 scale-110">
                                <Suspense fallback={null}><LaserFlow
                                    color="#00d2ff" 
                                    fogIntensity={0.65} 
                                    wispDensity={1.2}
                                    wispIntensity={12.0}
                                    verticalSizing={2.2}
                                    horizontalSizing={0.85}
                                    mouseTiltStrength={0.01}
                                    horizontalBeamOffset={0.0}
                                /></Suspense>
                            </div>
                            {/* Subtle fade overlay */}
                            <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-[#020617] opacity-60"></div>
                        </div>

                        {/* Interactive Ingestion Sandbox Card */}
                        <div className="relative z-10 w-full max-w-[420px] bg-[#0A0E17]/85 backdrop-blur-2xl border border-white/10 rounded-2xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden">
                            
                            {/* Card Glowing Header */}
                            <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-4">
                                <div className="flex items-center space-x-2">
                                    <div className={`w-2.5 h-2.5 rounded-full ${pulseActive ? 'bg-cyan-500 animate-ping' : 'bg-cyan-500'}`}></div>
                                    <span className="font-bold text-xs uppercase tracking-wider text-slate-300">SDK Sandbox</span>
                                </div>
                                <div className="flex space-x-1.5">
                                    <span className="text-[10px] text-slate-500 font-mono">localhost:5173</span>
                                </div>
                            </div>

                            {/* Sandbox Code Tabs */}
                            <div className="flex space-x-2 mb-4 bg-white/5 p-1 rounded-lg">
                                {['typescript', 'javascript', 'curl'].map((tab) => (
                                    <button
                                        key={tab}
                                        onClick={() => setSandboxTab(tab)}
                                        className={`flex-1 text-[10px] font-bold uppercase tracking-wider py-1.5 rounded-md transition-all ${
                                            sandboxTab === tab 
                                                ? 'bg-white/10 text-white shadow-sm' 
                                                : 'text-slate-400 hover:text-white'
                                        }`}
                                    >
                                        {tab === 'curl' ? 'cURL' : tab}
                                    </button>
                                ))}
                            </div>

                            {/* Sandbox Snippet */}
                            <div className="bg-[#020617] border border-white/5 rounded-xl p-4 font-mono text-xs text-slate-300 h-[140px] overflow-y-auto mb-4 relative group">
                                {sandboxTab === 'typescript' && (
                                    <div>
                                        <span className="text-purple-400">import</span> {'{ analytics }'} <span className="text-purple-400">from</span> <span className="text-green-300">'./sdk/analytics'</span>;<br/>
                                        analytics.<span className="text-blue-300">init</span>(<span className="text-green-300">'pk_live_pulse100'</span>);<br/><br/>
                                        <span className="text-blue-400">await</span> analytics.<span className="text-blue-300">track</span>(<span className="text-green-300">'button_click'</span>, {'{ target: \'launch\' }'});
                                    </div>
                                )}
                                {sandboxTab === 'javascript' && (
                                    <div>
                                        <span className="text-purple-400">import</span> {'{ analytics }'} <span className="text-purple-400">from</span> <span className="text-green-300">'./sdk/analytics'</span>;<br/>
                                        analytics.<span className="text-blue-300">init</span>(<span className="text-green-300">'pk_live_pulse100'</span>);<br/><br/>
                                        analytics.<span className="text-blue-300">track</span>(<span className="text-green-300">'button_click'</span>, {'{ target: \'launch\' }'});
                                    </div>
                                )}
                                {sandboxTab === 'curl' && (
                                    <div className="text-[10px] leading-relaxed">
                                        curl -X POST https://api.pulsetrack.io/v1/track \<br/>
                                        &nbsp;&nbsp;-H <span className="text-green-300">"Authorization: Bearer pk_live"</span> \<br/>
                                        &nbsp;&nbsp;-d <span className="text-green-300">{"'{\"event\": \"button_click\"}'"}</span>
                                    </div>
                                )}
                            </div>

                            {/* Simulation Terminal Log */}
                            <div className="bg-[#020617]/80 rounded-xl p-3 border border-white/5 font-mono text-[10px] h-[90px] overflow-y-auto mb-4 flex flex-col space-y-1 select-none">
                                <span className="text-slate-500 border-b border-white/5 pb-1 mb-1 block">Ingestion Logs</span>
                                {sandboxLogs.map((log) => (
                                    <span key={log.id} className={log.type === 'success' ? 'text-green-400 animate-pulse' : log.type === 'send' ? 'text-cyan-400' : 'text-slate-400'}>
                                        {log.text}
                                    </span>
                                ))}
                                <div ref={sandboxLogsEndRef} />
                            </div>

                            {/* Trigger Button */}
                            <button
                                onClick={handleTriggerSandboxEvent}
                                disabled={isSandboxSending}
                                className={`w-full py-3 rounded-xl font-extrabold text-xs uppercase tracking-widest transition-all ${
                                    isSandboxSending 
                                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                                        : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.6)] cursor-target'
                                }`}
                            >
                                {isSandboxSending ? 'Ingesting Event...' : 'Trigger SDK Event'}
                            </button>
                        </div>
                    </div>
                </div>
                {/* Dashboard Blue Glow */}
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/3 w-[1000px] h-[500px] bg-[#1d4ed8]/20 blur-[120px] rounded-full pointer-events-none z-0"></div>
            </section>

            {/* 3. 3D Dashboard Mockup */}
            <section id="features" className="py-20 px-4 flex justify-center relative overflow-hidden">
                {/* Subtle background glow instead of duplicate laser flow */}
                <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/5 to-purple-500/5 opacity-50 z-0"></div>
                <div 
                    ref={cardRef}
                    onMouseMove={handleMouseMove}
                    onMouseLeave={handleMouseLeave}
                    className="w-full max-w-[1200px] h-[600px] bg-[#0A0E17]/80 backdrop-blur-3xl border border-white/5 rounded-3xl overflow-hidden transition-all duration-300 ease-out flex relative z-10"
                    style={{ 
                        transformStyle: 'preserve-3d',
                        willChange: 'transform',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 40px rgba(29, 78, 216, 0.2)'
                    }}
                >
                    {/* Left Column (3 units) */}
                    <div className="w-[30%] border-r border-white/5 p-8 flex flex-col space-y-8 bg-[#0a0f1d]/40">
                        <div className="relative">
                            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                            <input type="text" placeholder="Search events..." className="w-full bg-white/5 border border-white/5 rounded-xl pl-12 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-white/20" />
                        </div>
                        <div className="flex flex-col space-y-4">
                            <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Live Streams</span>
                            <div className="bg-white/5 p-4 rounded-xl text-sm flex items-center space-x-3">
                                <div className="w-6 h-6 bg-blue-500/20 rounded flex items-center justify-center">
                                    <Cloud size={12} className="text-blue-400" />
                                </div>
                                <span className="font-medium text-white">Live Ingestion</span>
                            </div>
                            <div className="bg-transparent p-4 rounded-xl text-sm flex items-center space-x-3 hover:bg-white/5 cursor-pointer text-slate-400 hover:text-white transition-colors">
                                <div className="w-6 h-6 bg-white/5 rounded flex items-center justify-center">
                                    <Zap size={12} />
                                </div>
                                <span>Sequential Funnels</span>
                            </div>
                        </div>
                    </div>

                    {/* Center Column (Event Stream Ticker) */}
                    <div className="w-[45%] p-8 flex flex-col justify-start relative bg-[#0a0f1d]/20 border-r border-l border-white/5 overflow-hidden">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center space-x-2">
                                <span className="relative flex h-2 w-2">
                                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isStreamPlaying ? 'bg-green-400' : 'bg-yellow-400'}`}></span>
                                    <span className={`relative inline-flex rounded-full h-2 w-2 ${isStreamPlaying ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
                                </span>
                                <span className="text-[10px] uppercase tracking-widest text-slate-300 font-extrabold font-mono">Live Ingestion Stream</span>
                            </div>
                            <button 
                                onClick={() => setIsStreamPlaying(!isStreamPlaying)}
                                className="cursor-target text-[9px] font-bold uppercase tracking-wider px-2 py-1 bg-white/5 border border-white/10 rounded hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                            >
                                {isStreamPlaying ? 'PAUSE' : 'RESUME'}
                            </button>
                        </div>
                        
                        <div className="flex-1 flex flex-col space-y-3 overflow-y-auto pr-1">
                            {liveEvents.map((ev) => (
                                <div 
                                    key={ev.id} 
                                    className="bg-white/[0.02] border border-white/5 rounded-xl p-3 flex items-center justify-between text-xs hover:border-white/10 hover:bg-white/[0.04] transition-all"
                                >
                                    <div className="flex flex-col space-y-1 text-left">
                                        <div className="flex items-center space-x-2">
                                            <span className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase font-mono tracking-wider ${
                                                ev.type === 'signup' || ev.type === 'checkout_completed'
                                                    ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                                                    : ev.type === 'click'
                                                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                                                    : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                                            }`}>
                                                {ev.type}
                                            </span>
                                            <code className="text-[10px] text-slate-300 font-mono font-bold">{ev.details}</code>
                                        </div>
                                        <span className="text-[9px] text-slate-500 font-mono">{ev.iden}</span>
                                    </div>
                                    <div className="flex flex-col items-end space-y-1">
                                        <span className="text-[9px] text-green-400 font-mono font-medium">{ev.latency}</span>
                                        <span className="text-[8px] text-slate-500 uppercase tracking-widest font-extrabold">{ev.time}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Right Column (3 units) */}
                    <div className="w-[25%] border-l border-white/5 p-8 flex flex-col space-y-8 bg-[#0a0f1d]/40">
                        {/* Calendar Widget */}
                        <div className="flex flex-col">
                            <div className="flex justify-between items-center mb-6">
                                <span className="text-sm font-bold text-white">January 2024</span>
                            </div>
                            <div className="grid grid-cols-7 gap-2 text-[10px] text-center text-slate-500 mb-4">
                                <span>MO</span><span>TU</span><span>WE</span><span>TH</span><span>FR</span><span>SA</span><span>SU</span>
                            </div>
                            <div className="grid grid-cols-7 gap-2 text-xs text-center text-slate-400">
                                <span className="p-1">28</span><span className="p-1">29</span><span className="p-1">30</span>
                                <span className="p-1 rounded-full border border-white/20 text-white">1</span>
                                <span className="p-1 text-white">2</span><span className="p-1 text-white">3</span><span className="p-1 text-white">4</span>
                                <span className="p-1 text-white">5</span>
                                <span className="p-1 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 text-white shadow-[0_0_10px_rgba(59,130,246,0.5)]">6</span>
                                <span className="p-1 text-white">7</span><span className="p-1 text-white">8</span><span className="p-1 text-white">9</span>
                                <span className="p-1 text-white">10</span><span className="p-1 text-white">11</span>
                            </div>
                        </div>

                        {/* Upcoming Tasks */}
                        <div className="flex flex-col space-y-4">
                            <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">System Status</span>
                            <div className="bg-white/5 rounded-xl p-4 flex flex-col space-y-1 border border-white/5">
                                <span className="text-sm text-white font-medium">DB Connection</span>
                                <span className="text-xs text-green-500">Connected • Supabase</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. Integrations Marquee */}
            <section className="py-20 overflow-hidden relative z-10 border-t border-b border-white/5 bg-[#0a0f1d]/30">
                <div className="absolute inset-0 bg-gradient-to-r from-[#020617] via-transparent to-[#020617] z-10 pointer-events-none"></div>
                <div className="text-center mb-10 relative z-20">
                    <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Seamlessly integrates with your modern stack</span>
                </div>
                <div className="animate-marquee flex whitespace-nowrap opacity-70 hover:opacity-100 transition-opacity duration-500">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="flex items-center space-x-16 text-slate-400 text-lg font-bold tracking-widest uppercase mx-8" style={{ fontFamily: "'Satoshi', sans-serif" }}>
                            <span className="flex items-center space-x-3 bg-white/5 px-6 py-3 rounded-2xl border border-white/10 hover:border-blue-500/50 hover:bg-blue-500/10 hover:text-white transition-all cursor-pointer"><Globe size={18} className="text-blue-400"/><span>VERCEL</span></span>
                            <span className="flex items-center space-x-3 bg-white/5 px-6 py-3 rounded-2xl border border-white/10 hover:border-green-500/50 hover:bg-green-500/10 hover:text-white transition-all cursor-pointer"><Database size={18} className="text-green-400"/><span>SUPABASE</span></span>
                            <span className="flex items-center space-x-3 bg-white/5 px-6 py-3 rounded-2xl border border-white/10 hover:border-purple-500/50 hover:bg-purple-500/10 hover:text-white transition-all cursor-pointer"><Layers size={18} className="text-purple-400"/><span>NEXT.JS</span></span>
                            <span className="flex items-center space-x-3 bg-white/5 px-6 py-3 rounded-2xl border border-white/10 hover:border-pink-500/50 hover:bg-pink-500/10 hover:text-white transition-all cursor-pointer"><Cpu size={18} className="text-pink-400"/><span>AWS</span></span>
                            <span className="flex items-center space-x-3 bg-white/5 px-6 py-3 rounded-2xl border border-white/10 hover:border-yellow-500/50 hover:bg-yellow-500/10 hover:text-white transition-all cursor-pointer"><Activity size={18} className="text-yellow-400"/><span>LINEAR</span></span>
                        </div>
                    ))}
                </div>
            </section>

            {/* 5. Mastery Bento Grid */}
            <section id="architecture" className="py-20 px-4 scroll-mt-20">
                <div className="max-w-[1200px] mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="font-extrabold text-4xl mb-4 bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>System Architecture</h2>
                        <p className="text-slate-400 text-lg">A suite of tools designed to fade into the background while you create.</p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 scroll-mt-20">
                        
                        {/* Card 1 (Span 2) */}
                        <div 
                            onMouseMove={handleCardMouseMove}
                            className="cursor-target md:col-span-2 bg-white/[0.02] border border-white/5 rounded-2xl p-8 flex flex-col justify-between h-[300px] hover:border-white/20 hover:bg-gradient-to-br hover:from-blue-500/[0.02] hover:to-transparent transition-all duration-500 group relative overflow-hidden"
                        >
                            <div 
                                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                                style={{
                                    background: `radial-gradient(400px circle at var(--mouse-x, 0px) var(--mouse-y, 0px), rgba(59, 130, 246, 0.08), transparent 50%)`
                                }}
                            />
                            <div className="relative z-10 w-12 h-12 bg-white/5 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                <Sparkles size={20} className="text-white group-hover:text-blue-400 transition-colors" />
                            </div>
                            <div className="relative z-10">
                               <h3 className="font-extrabold text-2xl mb-2 text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Tracking SDK</h3>
                                <p className="text-slate-400 text-sm">A lightweight JavaScript SDK that auto-captures context (UA, URL, IDs) and pushes events to the ingestion API.</p>
                            </div>
                        </div>

                        {/* Card 2 (Span 1) */}
                        <div 
                            onMouseMove={handleCardMouseMove}
                            className="cursor-target bg-white/[0.02] border border-white/5 rounded-2xl p-8 flex flex-col justify-between h-[300px] hover:border-white/20 hover:bg-gradient-to-br hover:from-green-500/[0.02] hover:to-transparent transition-all duration-500 group relative overflow-hidden"
                        >
                            <div 
                                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                                style={{
                                    background: `radial-gradient(400px circle at var(--mouse-x, 0px) var(--mouse-y, 0px), rgba(34, 197, 94, 0.08), transparent 50%)`
                                }}
                            />
                            <div className="relative z-10 w-12 h-12 bg-white/5 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                <Shield size={20} className="text-white group-hover:text-green-400 transition-colors" />
                            </div>
                            <div className="relative z-10">
                                <h3 className="font-extrabold text-2xl mb-2 text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Event Ingestion API</h3>
                                <p className="text-slate-400 text-sm">Fast, non-blocking API that validates and persists raw events using strictly optimized SQL.</p>
                            </div>
                        </div>

                        {/* Card 3 (Span 1) */}
                        <div 
                            onMouseMove={handleCardMouseMove}
                            className="cursor-target bg-white/[0.02] border border-white/5 rounded-2xl p-8 flex flex-col justify-between h-[300px] hover:border-white/20 hover:bg-gradient-to-br hover:from-yellow-500/[0.02] hover:to-transparent transition-all duration-500 group relative overflow-hidden"
                        >
                            <div 
                                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                                style={{
                                    background: `radial-gradient(400px circle at var(--mouse-x, 0px) var(--mouse-y, 0px), rgba(234, 179, 8, 0.08), transparent 50%)`
                                }}
                            />
                            <div className="relative z-10 w-12 h-12 bg-white/5 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                <Zap size={20} className="text-white group-hover:text-yellow-400 transition-colors group-hover:animate-pulse" />
                            </div>
                            <div className="relative z-10">
                                <h3 className="font-extrabold text-2xl mb-2 text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Analytics Engine</h3>
                                <p className="text-slate-400 text-sm">Uses SQL CTEs and window functions to compute complex metrics like sequential funnels on-the-fly.</p>
                            </div>
                        </div>

                        {/* Card 4 (Span 1) */}
                        <div 
                            onMouseMove={handleCardMouseMove}
                            className="cursor-target bg-white/[0.02] border border-white/5 rounded-2xl p-8 flex flex-col justify-between h-[300px] hover:border-white/20 hover:bg-gradient-to-br hover:from-cyan-500/[0.02] hover:to-transparent transition-all duration-500 group relative overflow-hidden"
                        >
                            <div 
                                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                                style={{
                                    background: `radial-gradient(400px circle at var(--mouse-x, 0px) var(--mouse-y, 0px), rgba(6, 182, 212, 0.08), transparent 50%)`
                                }}
                            />
                            <div className="relative z-10 w-12 h-12 bg-white/5 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                <Database size={20} className="text-white group-hover:text-cyan-400 transition-colors" />
                            </div>
                            <div className="relative z-10">
                                <h3 className="font-extrabold text-2xl mb-2 text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>PostgreSQL Scale</h3>
                                <p className="text-slate-400 text-sm">Scalable event storage with partial indexing for fast analytics queries. Target ingestion time: &lt;50ms.</p>
                            </div>
                        </div>

                        {/* Card 5 (Span 1) */}
                        <div 
                            onMouseMove={handleCardMouseMove}
                            className="cursor-target bg-white/[0.02] border border-white/5 rounded-2xl p-8 flex flex-col justify-between h-[300px] hover:border-white/20 hover:bg-gradient-to-br hover:from-pink-500/[0.02] hover:to-transparent transition-all duration-500 group relative overflow-hidden"
                        >
                            <div 
                                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                                style={{
                                    background: `radial-gradient(400px circle at var(--mouse-x, 0px) var(--mouse-y, 0px), rgba(236, 72, 153, 0.08), transparent 50%)`
                                }}
                            />
                            <div className="relative z-10 w-12 h-12 bg-white/5 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                <Activity size={20} className="text-white group-hover:text-pink-400 transition-colors" />
                            </div>
                            <div className="relative z-10">
                                <h3 className="font-extrabold text-2xl mb-2 text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Live Telemetry</h3>
                                <p className="text-slate-400 text-sm">Monitor events as they happen with sub-second latency across your entire application ecosystem.</p>
                            </div>
                        </div>

                        {/* Card 6 (Span 1) */}
                        <div 
                            onMouseMove={handleCardMouseMove}
                            className="cursor-target bg-white/[0.02] border border-white/5 rounded-2xl p-8 flex flex-col justify-between h-[300px] hover:border-white/20 hover:bg-gradient-to-br hover:from-indigo-500/[0.02] hover:to-transparent transition-all duration-500 group relative overflow-hidden"
                        >
                            <div 
                                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                                style={{
                                    background: `radial-gradient(400px circle at var(--mouse-x, 0px) var(--mouse-y, 0px), rgba(99, 102, 241, 0.08), transparent 50%)`
                                }}
                            />
                            <div className="relative z-10 w-12 h-12 bg-white/5 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                <Cpu size={20} className="text-white group-hover:text-indigo-400 transition-colors" />
                            </div>
                            <div className="relative z-10">
                                <h3 className="font-extrabold text-2xl mb-2 text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Edge Compute</h3>
                                <p className="text-slate-400 text-sm">Deploy data-collection scripts closer to your users for unparalleled speed and reliability.</p>
                            </div>
                        </div>

                        {/* Card 7 (Span 3 - Interactive Neural Network) */}
                        <div 
                            className="md:col-span-3 w-full h-[350px] flex items-center justify-center relative overflow-hidden rounded-2xl"
                        >
                            <Suspense fallback={<div className="h-full w-full" />}><NeuralNetwork3D /></Suspense>
                        </div>

                    </div>
                </div>
            </section>

            {/* 5.25 The Data Journey (Storytelling) */}
            <section className="pt-28 pb-20 px-4 relative overflow-hidden">
                <div className="max-w-[1200px] mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="font-extrabold text-4xl mb-4 bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>The Data Journey: From Noise to Signal</h2>
                        <p className="text-slate-400 text-lg">See how PulseTrack transforms raw events into actionable insights in three simple steps.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">

                        {/* Step 1 */}
                        <div className="relative z-10 bg-white/[0.02] border border-white/5 rounded-2xl p-6 flex flex-col items-center text-center hover:border-white/20 hover:bg-white/[0.04] transition-all group">
                            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                                <Terminal size={24} className="text-blue-400" />
                            </div>
                            <span className="text-xs uppercase tracking-widest text-blue-400 font-bold mb-2">Step 1: Capture</span>
                            <h3 className="font-extrabold text-xl mb-2 text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Integrate the SDK</h3>
                            <p className="text-slate-400 text-sm">Drop the &lt; 5kb SDK into your app. It auto-captures context without slowing down your site.</p>
                        </div>

                        {/* Step 2 */}
                        <div className="relative z-10 bg-white/[0.02] border border-white/5 rounded-2xl p-6 flex flex-col items-center text-center hover:border-white/20 hover:bg-white/[0.04] transition-all group">
                            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                                <Server size={24} className="text-purple-400" />
                            </div>
                            <span className="text-xs uppercase tracking-widest text-purple-400 font-bold mb-2">Step 2: Ingest</span>
                            <h3 className="font-extrabold text-xl mb-2 text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Stream Events</h3>
                            <p className="text-slate-400 text-sm">Events are streamed to our optimized edge API. Validated in milliseconds, persisted forever.</p>
                        </div>

                        {/* Step 3 */}
                        <div className="relative z-10 bg-white/[0.02] border border-white/5 rounded-2xl p-6 flex flex-col items-center text-center hover:border-white/20 hover:bg-white/[0.04] transition-all group">
                            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                                <TrendingUp size={24} className="text-green-400" />
                            </div>
                            <span className="text-xs uppercase tracking-widest text-green-400 font-bold mb-2">Step 3: Focus</span>
                            <h3 className="font-extrabold text-xl mb-2 text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Visualize Insights</h3>
                            <p className="text-slate-400 text-sm">Query sequential funnels and user paths instantly. Find your signal in the noise.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5.5 Developer Experience */}
            <section className="pt-28 pb-20 px-4 border-t border-white/5 relative overflow-hidden">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/10 blur-[120px] rounded-full pointer-events-none"></div>
                <div className="max-w-[1200px] mx-auto flex flex-col lg:flex-row items-center gap-12 relative z-10">
                    <div className="lg:w-1/2 space-y-6">
                        <div className="inline-flex items-center space-x-2 bg-white/5 border border-white/10 rounded-full px-3 py-1 mb-4">
                            <Code size={14} className="text-blue-400" />
                            <span className="text-[10px] uppercase tracking-widest text-slate-300 font-bold">Developer First</span>
                        </div>
                        <h2 className="font-extrabold text-4xl bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent leading-[1.2]" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
                            Minutes to integrate.<br />Milliseconds to execute.
                        </h2>
                        <p className="text-slate-400 text-lg leading-relaxed">
                            Our SDK is strictly typed, heavily tested, and weighs less than 5kb. No bloated dependencies, no complex configurations—just pure, unadulterated performance.
                        </p>
                        <ul className="space-y-3 pt-4">
                            {[
                                'Fully typed TypeScript SDK',
                                'Automatic offline retry queue',
                                'Zero-dependency architecture'
                            ].map((feature, i) => (
                                <li key={i} className="flex items-center space-x-3 text-sm text-slate-300">
                                    <CheckCircle size={16} className="text-green-400" />
                                    <span>{feature}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="lg:w-1/2 w-full">
                        <div className="bg-[#0a0f1d] border border-white/10 rounded-2xl overflow-hidden shadow-2xl relative">
                            {/* Header with window controls & tabs */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 border-b border-white/5 bg-[#020617]/50 gap-3">
                                <div className="flex items-center space-x-2">
                                    <div className="flex space-x-1.5">
                                        <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                                        <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                                        <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
                                    </div>
                                    <span className="ml-3 text-[10px] text-slate-500 font-mono select-none">
                                        {sdkTab === 'typescript' ? 'track.ts' : sdkTab === 'javascript' ? 'track.js' : 'install.sh'}
                                    </span>
                                </div>
                                <div className="flex space-x-2 bg-white/5 p-0.5 rounded-lg">
                                    {['typescript', 'javascript', 'curl'].map((tab) => (
                                        <button
                                            key={tab}
                                            onClick={() => setSdkTab(tab)}
                                            className={`text-[9px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded transition-all ${
                                                sdkTab === tab 
                                                    ? 'bg-white/10 text-white' 
                                                    : 'text-slate-500 hover:text-white'
                                            }`}
                                        >
                                            {tab === 'curl' ? 'cURL' : tab}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            {/* Code editor body */}
                            <div className="p-6 text-sm font-mono leading-relaxed overflow-x-auto text-slate-300 min-h-[180px] relative">
                                {/* Copy Button */}
                                <button
                                    onClick={() => {
                                        const codeText = {
                                            typescript: `import { PulseTrack } from '@pulsetrack/sdk';\n\n// Initialize the engine\nconst analytics = new PulseTrack('pk_live_12345');\n\n// Track instantly\nawait analytics.track('user_signup', {\n  plan: 'pro',\n  source: 'landing_page'\n});`,
                                            javascript: `const { PulseTrack } = require('@pulsetrack/sdk');\n\n// Initialize the engine\nconst analytics = new PulseTrack('pk_live_12345');\n\n// Track instantly\nanalytics.track('user_signup', {\n  plan: 'pro',\n  source: 'landing_page'\n}).then(() => console.log('Tracked!'));`,
                                            curl: `curl -X POST https://api.pulsetrack.io/v1/track \\\n  -H "Authorization: Bearer pk_live_12345" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "event": "user_signup",\n    "properties": {\n      "plan": "pro",\n      "source": "landing_page"\n    }\n  }'`
                                        }[sdkTab];
                                        navigator.clipboard.writeText(codeText);
                                        setIsCopied(true);
                                        setTimeout(() => setIsCopied(false), 2000);
                                    }}
                                    className="absolute right-4 top-4 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1 text-[10px] font-bold text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-target select-none"
                                >
                                    {isCopied ? 'Copied!' : 'Copy Code'}
                                </button>

                                {sdkTab === 'typescript' && (
                                    <div>
                                        <span className="text-purple-400">import</span> {'{ PulseTrack }'} <span className="text-purple-400">from</span> <span className="text-green-300">'@pulsetrack/sdk'</span>;<br />
                                        <span className="text-slate-500">// Initialize the engine</span><br />
                                        <span className="text-purple-400">const</span> analytics = <span className="text-purple-400">new</span> <span className="text-yellow-200">PulseTrack</span>(<span className="text-green-300">'pk_live_12345'</span>);<br /><br />
                                        <span className="text-slate-500">// Track instantly</span><br />
                                        <span className="text-blue-400">await</span> analytics.<span className="text-blue-300">track</span>(<span className="text-green-300">'user_signup'</span>, {'{'}<br />
                                        &nbsp;&nbsp;plan: <span className="text-green-300">'pro'</span>,<br />
                                        &nbsp;&nbsp;source: <span className="text-green-300">'landing_page'</span><br />
                                        {'}'});
                                    </div>
                                )}
                                {sdkTab === 'javascript' && (
                                    <div>
                                        <span className="text-purple-400">const</span> {'{ PulseTrack }'} = <span className="text-blue-300">require</span>(<span className="text-green-300">'@pulsetrack/sdk'</span>);<br /><br />
                                        <span className="text-slate-500">// Initialize the engine</span><br />
                                        <span className="text-purple-400">const</span> analytics = <span className="text-purple-400">new</span> <span className="text-yellow-200">PulseTrack</span>(<span className="text-green-300">'pk_live_12345'</span>);<br /><br />
                                        <span className="text-slate-500">// Track instantly</span><br />
                                        analytics.<span className="text-blue-300">track</span>(<span className="text-green-300">'user_signup'</span>, {'{'}<br />
                                        &nbsp;&nbsp;plan: <span className="text-green-300">'pro'</span>,<br />
                                        &nbsp;&nbsp;source: <span className="text-green-300">'landing_page'</span><br />
                                        {'}'}).<span className="text-blue-300">then</span>(() =&gt; console.<span className="text-blue-300">log</span>(<span className="text-green-300">'Tracked!'</span>));
                                    </div>
                                )}
                                {sdkTab === 'curl' && (
                                    <div className="leading-relaxed">
                                        <span className="text-slate-500"># Send directly via REST</span><br />
                                        curl -X POST <span className="text-green-300">https://api.pulsetrack.io/v1/track</span> \<br />
                                        &nbsp;&nbsp;-H <span className="text-green-300">"Authorization: Bearer pk_live_12345"</span> \<br />
                                        &nbsp;&nbsp;-H <span className="text-green-300">"Content-Type: application/json"</span> \<br />
                                        &nbsp;&nbsp;-d <span className="text-green-300">{"'{"}</span><br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-green-300">"event": "user_signup",</span><br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-green-300">"properties": {"{"}</span><br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-green-300">"plan": "pro",</span><br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-green-300">"source": "landing_page"</span><br />
                                        &nbsp;&nbsp;&nbsp;&nbsp;<span className="text-green-300">{"}"}</span><br />
                                        &nbsp;&nbsp;<span className="text-green-300">{"}'"}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Interactive Ingestion & Cost Calculator */}
            <section className="py-20 px-4 border-t border-white/5 relative overflow-hidden">
                <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-500/5 blur-[120px] rounded-full pointer-events-none"></div>
                <div className="max-w-[1000px] mx-auto relative z-10">
                    <div className="text-center mb-16">
                        <span className="text-xs uppercase tracking-widest text-emerald-400 font-bold bg-emerald-400/10 border border-emerald-400/20 px-3 py-1 rounded-full">Cost Optimization</span>
                        <h2 className="font-extrabold text-4xl mt-4 mb-4 bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Compare Ingestion Economics</h2>
                        <p className="text-slate-400 text-lg">Traditional SaaS markup on raw events is over 1000%. Calculate your self-hosted database savings.</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 bg-white/[0.02] border border-white/5 p-8 md:p-12 rounded-3xl backdrop-blur-xl">
                        {/* Sliders Side */}
                        <div className="space-y-8 flex flex-col justify-center">
                            <div>
                                <div className="flex justify-between items-center mb-4">
                                    <label className="text-sm font-bold text-slate-300 uppercase tracking-wider">Monthly Active Users (MAU)</label>
                                    <span className="text-emerald-400 font-mono font-bold text-lg">{mau.toLocaleString()}</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="5000" 
                                    max="1000000" 
                                    step="5000"
                                    value={mau}
                                    onChange={(e) => setMau(parseInt(e.target.value))}
                                    className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                                />
                                <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-2">
                                    <span>5K</span>
                                    <span>250K</span>
                                    <span>500K</span>
                                    <span>750K</span>
                                    <span>1M MAU</span>
                                </div>
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-4">
                                    <label className="text-sm font-bold text-slate-300 uppercase tracking-wider">Events Per User / Month</label>
                                    <span className="text-emerald-400 font-mono font-bold text-lg">{eventsPerUser}</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="10" 
                                    max="300" 
                                    step="5"
                                    value={eventsPerUser}
                                    onChange={(e) => setEventsPerUser(parseInt(e.target.value))}
                                    className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                                />
                                <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-2">
                                    <span>10 ev</span>
                                    <span>100 ev</span>
                                    <span>200 ev</span>
                                    <span>300 ev</span>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
                                <div className="flex justify-between text-xs text-slate-400">
                                    <span>Total Monthly Events Ingested:</span>
                                    <span className="font-mono text-white font-bold">{(mau * eventsPerUser).toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between text-xs text-slate-400">
                                    <span>PostgreSQL Database Size:</span>
                                    <span className="font-mono text-white font-bold">{((mau * eventsPerUser * 0.0003).toFixed(1))} GB / mo</span>
                                </div>
                            </div>
                        </div>

                        {/* Cost Comparison Side */}
                        <div className="flex flex-col justify-between space-y-8 bg-black/40 border border-white/5 p-6 rounded-2xl">
                            <div>
                                <h3 className="font-bold text-sm uppercase tracking-wider text-slate-400 mb-6">Estimated Cost / Month</h3>
                                
                                {/* Traditional SaaS */}
                                <div className="space-y-2 mb-6">
                                    <div className="flex justify-between items-end text-sm">
                                        <span className="text-slate-400">Traditional Analytics SaaS</span>
                                        <span className="font-mono font-bold text-red-400 text-lg">
                                            ${((mau * eventsPerUser) <= 100000 ? 0 : Math.ceil(((mau * eventsPerUser) - 100000) * 0.00008 + 120)).toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-gradient-to-r from-red-500 to-red-400 rounded-full transition-all duration-300"
                                            style={{ width: `${Math.min(100, Math.max(10, ((mau * eventsPerUser) / 1000000) * 100))}%` }}
                                        />
                                    </div>
                                </div>

                                {/* Pulse-Track */}
                                <div className="space-y-2">
                                    <div className="flex justify-between items-end text-sm">
                                        <div className="flex items-center space-x-2">
                                            <span className="text-white font-bold">Pulse-Track (Self-hosted)</span>
                                            <span className="text-[10px] text-emerald-400 font-bold border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 rounded uppercase">Zero Markup</span>
                                        </div>
                                        <span className="font-mono font-bold text-emerald-400 text-xl">
                                            ${((mau * eventsPerUser * 0.0003) <= 5 ? 0 : 25)}
                                        </span>
                                    </div>
                                    <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-300"
                                            style={{ width: `${((mau * eventsPerUser * 0.0003) <= 5 ? 2 : 12)}%` }}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-6 border-t border-white/5">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-[10px] uppercase text-slate-500 tracking-wider">Estimated Monthly Savings</p>
                                        <p className="text-2xl font-black text-white font-mono mt-1">
                                            ${Math.max(0, (((mau * eventsPerUser) <= 100000 ? 0 : Math.ceil(((mau * eventsPerUser) - 100000) * 0.00008 + 120)) - ((mau * eventsPerUser * 0.0003) <= 5 ? 0 : 25))).toLocaleString()}
                                        </p>
                                    </div>
                                    <button 
                                        onClick={() => navigate('/onboarding')}
                                        className="bg-emerald-400 text-black hover:bg-emerald-300 font-bold text-xs uppercase px-4 py-2.5 rounded-lg transition-all shadow-[0_0_15px_rgba(52,211,153,0.3)] hover:scale-105"
                                    >
                                        Get Started
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6. FAQ Accordion */}
            <section id="faq" className="py-20 px-4 scroll-mt-20">
                <div className="max-w-[800px] mx-auto">
                    <h2 className="font-extrabold text-4xl mb-12 text-center text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Common Questions</h2>
                    
                    <div className="space-y-4">
                        {[
                            { id: 1, q: "How does the ingestion API scale?", a: "Our backend is optimized for sub-50ms ingestion times using Node.js and raw SQL queries. Direct DB insertion handles millions of events efficiently." },
                            { id: 2, q: "What database does it use?", a: "It uses PostgreSQL (via Supabase), leveraging composite indexes and GIN indexes for fast retrieval of JSONB properties." },
                            { id: 3, q: "Can I track custom events?", a: "Yes, the SDK allows `analytics.track('event_name', { props })` for any custom payload, with schema validation via Zod." }
                        ].map((item) => (
                            <div key={item.id} className="cursor-target bg-white/[0.02] border border-white/5 rounded-2xl overflow-hidden hover:bg-white/[0.04] transition-colors">
                                <div 
                                    className="p-6 flex justify-between items-center cursor-pointer"
                                    onClick={() => toggleFaq(item.id)}
                                >
                                    <h3 className="font-bold text-lg text-white">{item.q}</h3>
                                    <div className={`transform transition-transform duration-300 text-slate-400 ${faqOpen[item.id] ? 'rotate-180' : ''}`}>
                                        <ChevronDown size={20} />
                                    </div>
                                </div>
                                <div className={`grid transition-all duration-300 ease-in-out ${faqOpen[item.id] ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                                    <div className="overflow-hidden">
                                        <div className="px-6 pb-6 text-slate-400 text-sm">
                                            {item.a}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 6.5 Final CTA */}
            <section className="py-32 px-4 relative overflow-hidden border-t border-white/5">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-500/5 blur-[150px] rounded-full pointer-events-none"></div>
                <div className="max-w-[800px] mx-auto text-center relative z-10 flex flex-col items-center">
                    <div className="mb-6">
                        <TrueFocus 
                            sentence="Ready to find your signal in the noise?"
                            blurAmount={5}
                            borderColor="#3b82f6"
                            glowColor="rgba(59, 130, 246, 0.6)"
                            animationDuration={0.5}
                            pauseBetweenAnimations={1}
                        />
                    </div>
                    <p className="text-slate-400 text-lg md:text-xl mb-12 max-w-2xl">
                        Start tracking 100,000 events per month for free. No credit card required. Upgrade when you hit massive scale.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-4">
                        <button 
                            onClick={() => navigate('/onboarding')}
                            className="cursor-target w-full sm:w-auto bg-white text-[#020617] font-bold px-10 py-4 rounded-full hover:bg-slate-200 transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] text-sm"
                        >
                            Start Building for Free
                        </button>
                        <button 
                            onClick={() => navigate('/dashboard')}
                            className="cursor-target w-full sm:w-auto bg-transparent border border-white/20 text-white font-bold px-10 py-4 rounded-full hover:bg-white/5 transition-all text-sm"
                        >
                            View Live Demo
                        </button>
                    </div>
                </div>
            </section>

            {/* 7. Modular Footer */}
            <footer className="border-t border-white/5 py-20 px-4">
                <div className="max-w-[1200px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-10">
                    <div>
                        <div className="flex items-center space-x-2 mb-4 cursor-target">
                            <div className="w-4 h-4 bg-blue-500 rounded-full animate-pulse"></div>
                            <span className="font-extrabold tracking-tight uppercase text-lg text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>PulseTrack</span>
                        </div>
                        <div className="relative bg-white/[0.03] border border-white/5 rounded-xl p-4 mt-6 max-w-[280px]">
                            {/* Speech bubble arrow */}
                            <div className="absolute -top-1.5 left-4 w-3 h-3 bg-[#020617] border-t border-l border-white/5 transform rotate-45"></div>
                            <p className="text-slate-400 text-sm leading-relaxed">A production-grade, high-performance event analytics system inspired by Amplitude.</p>
                        </div>
                    </div>
                    <div>
                        <span className="text-xs uppercase tracking-widest text-white font-bold mb-6 block">PRODUCT</span>
                        <div className="flex flex-col space-y-4 text-sm text-slate-400">
                            <a href="#" className="cursor-target w-fit hover:text-white transition-colors">Showcase</a>
                            <a href="#" className="cursor-target w-fit hover:text-white transition-colors">Updates</a>
                            <a href="#" className="cursor-target w-fit hover:text-white transition-colors">Desktop App</a>
                        </div>
                    </div>
                    <div>
                        <span className="text-xs uppercase tracking-widest text-white font-bold mb-6 block">COMPANY</span>
                        <div className="flex flex-col space-y-4 text-sm text-slate-400">
                            <a href="#" className="cursor-target w-fit hover:text-white transition-colors">About</a>
                            <a href="#" className="cursor-target w-fit hover:text-white transition-colors">Journal</a>
                            <a href="#" className="cursor-target w-fit hover:text-white transition-colors">Careers</a>
                        </div>
                    </div>
                    <div>
                        <span className="text-xs uppercase tracking-widest text-white font-bold mb-6 block">LEGAL</span>
                                <div className="flex flex-col space-y-4 text-sm text-slate-400">
                            <a href="#" className="cursor-target w-fit hover:text-white transition-colors">Privacy</a>
                            <a href="#" className="cursor-target w-fit hover:text-white transition-colors">Terms</a>
                        </div>
                    </div>
                </div>
                <div className="max-w-[1200px] mx-auto mt-20 text-center text-sm md:text-base text-slate-500 border-t border-white/5 pt-8">
                    <span>Hi, I'm Aviral — a Full Stack Developer specializing in scalable Backend systems, Event-driven architectures, and Modern web applications.</span>
                </div>
            </footer>

            {/* 8. Contact for Enquiry Section */}
            <section className="py-24 px-4 relative overflow-hidden border-t border-white/5 bg-[#020617]">
                {/* Background radial glow */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-blue-500/5 blur-[120px] rounded-full pointer-events-none z-0"></div>
                
                <div className="max-w-[1200px] mx-auto text-center relative z-10">
                    {/* Badge */}
                    <div className="inline-flex items-center space-x-2 bg-white/5 border border-white/10 rounded-full px-3 py-1 mb-4 cursor-target">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                        <span className="text-[10px] uppercase tracking-widest text-slate-300 font-extrabold">CONTACT</span>
                    </div>
                    
                    {/* Heading */}
                    <h2 className="font-extrabold text-4xl mb-4 bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
                        Contact for Enquiry
                    </h2>
                    
                    {/* Subtitle */}
                    <p className="text-slate-400 text-sm md:text-base mb-12 max-w-2xl mx-auto leading-relaxed">
                        Feel free to connect with me for collaborations, projects, internships, freelance work, or general enquiries.
                    </p>
                    
                    {/* Contact Cards Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                        {[
                            {
                                name: 'LinkedIn',
                                href: 'https://www.linkedin.com/in/aviral1409/',
                                displayValue: 'linkedin.com/in/aviral1409',
                                icon: <Linkedin size={22} className="text-white group-hover:text-blue-400 transition-colors duration-300" />,
                                glowColor: 'rgba(59, 130, 246, 0.08)',
                                target: '_blank',
                                rel: 'noopener noreferrer'
                            },
                            {
                                name: 'Email',
                                href: 'mailto:aviral.ashu09@gmail.com',
                                displayValue: 'aviral.ashu09@gmail.com',
                                icon: <Mail size={22} className="text-white group-hover:text-cyan-400 transition-colors duration-300" />,
                                glowColor: 'rgba(6, 182, 212, 0.08)',
                                target: '_self',
                                rel: ''
                            },
                            {
                                name: 'GitHub',
                                href: 'https://github.com/Aviral-09',
                                displayValue: 'github.com/Aviral-09',
                                icon: <Github size={22} className="text-white group-hover:text-purple-400 transition-colors duration-300" />,
                                glowColor: 'rgba(168, 85, 247, 0.08)',
                                target: '_blank',
                                rel: 'noopener noreferrer'
                            },
                            {
                                name: 'X / Twitter',
                                href: 'https://x.com/Aviral_Mishra09',
                                displayValue: 'x.com/Aviral_Mishra09',
                                icon: (
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-white group-hover:text-slate-200 transition-colors duration-300">
                                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                                    </svg>
                                ),
                                glowColor: 'rgba(255, 255, 255, 0.06)',
                                target: '_blank',
                                rel: 'noopener noreferrer'
                            }
                        ].map((item) => (
                            <a
                                key={item.name}
                                href={item.href}
                                target={item.target}
                                rel={item.rel}
                                onMouseMove={handleCardMouseMove}
                                className="group relative overflow-hidden cursor-target bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 hover:border-white/20 rounded-2xl p-6 flex flex-col items-center justify-center text-center transition-all duration-500 min-h-[140px] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                {/* Spotlight Effect */}
                                <div 
                                    className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                                    style={{
                                        background: `radial-gradient(350px circle at var(--mouse-x, 0px) var(--mouse-y, 0px), ${item.glowColor}, transparent 50%)`
                                    }}
                                />
                                
                                {/* Icon Container */}
                                <div className="relative z-10 w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 group-hover:bg-white/10 transition-all duration-300">
                                    {item.icon}
                                </div>
                                
                                {/* Label */}
                                <span className="relative z-10 font-bold text-base text-white mb-1 group-hover:text-blue-400 transition-colors duration-300">
                                    {item.name}
                                </span>
                                
                                {/* Sub-label/link */}
                                <span className="relative z-10 text-[11px] text-slate-500 font-mono tracking-wider truncate max-w-full">
                                    {item.displayValue}
                                </span>
                            </a>
                        ))}
                    </div>
                    
                    {/* Bottom Status Text */}
                    <p className="text-slate-500 text-sm font-medium tracking-wide">
                        Available for internships, freelance projects, collaborations and technical discussions.
                    </p>
                </div>
            </section>
                </>
            )}
        </div>
    );
}
