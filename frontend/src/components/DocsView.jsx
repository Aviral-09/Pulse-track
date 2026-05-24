import React, { useState } from 'react';
import {
    Book,
    BookOpen,
    Code,
    Shield,
    Activity,
    Link,
    AlertTriangle,
    CheckCircle2,
    Info,
    Terminal,
    ChevronDown,
    ChevronUp,
    Copy,
    Check
} from 'lucide-react';

// macOS Window-style Interactive Code Block component
const CodeBlock = ({ code, language }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="relative group rounded-2xl border border-white/5 bg-[#020617] overflow-hidden shadow-2xl">
            {/* Toolbar */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/5 bg-white/[0.01] select-none">
                <div className="flex items-center space-x-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500/80"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500/80"></span>
                    <span className="pl-2 text-[10px] font-bold font-mono tracking-widest text-slate-500 uppercase">{language}</span>
                </div>
                <button
                    onClick={handleCopy}
                    className="flex items-center space-x-1.5 hover:text-white transition-colors cursor-target py-1 px-2.5 rounded bg-white/5 hover:bg-white/10 text-[9px] uppercase tracking-wider font-extrabold border border-white/5"
                >
                    {copied ? (
                        <>
                            <Check size={10} className="text-cyan-400" />
                            <span className="text-cyan-400">Copied</span>
                        </>
                    ) : (
                        <>
                            <Copy size={10} className="text-slate-400 group-hover:text-white" />
                            <span>Copy</span>
                        </>
                    )}
                </button>
            </div>
            {/* Code */}
            <pre className="p-6 text-xs font-mono text-slate-300 overflow-x-auto leading-relaxed select-text custom-scrollbar">
                <code>{code}</code>
            </pre>
        </div>
    );
};

const DocsView = () => {
    const [activeSection, setActiveSection] = useState('overview');

    const sections = [
        { id: 'overview', title: 'Product Overview', icon: Book },
        { id: 'concepts', title: 'Core Concepts', icon: Info },
        { id: 'quickstart', title: 'Quick Start', icon: Terminal },
        { id: 'events', title: 'Event Design Guide', icon: Activity },
        { id: 'identity', title: 'Identity Handling', icon: Link },
        { id: 'analytics', title: 'Analytics Explained', icon: BookOpen },
        { id: 'mistakes', title: 'Common Mistakes', icon: AlertTriangle },
    ];

    return (
        <div className="flex flex-col md:flex-row h-full w-full animate-in fade-in duration-500 bg-[#0A0E17]/20">
            {/* Nav */}
            <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-white/5 p-4 md:p-6 space-y-2 overflow-x-auto md:overflow-y-auto flex md:flex-col shrink-0 custom-scrollbar select-none">
                <header className="hidden md:block mb-8">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Documentation</h3>
                </header>
                {sections.map(s => {
                    const Icon = s.icon;
                    const isActive = activeSection === s.id;
                    return (
                        <button
                            key={s.id}
                            onClick={() => setActiveSection(s.id)}
                            className={`w-auto md:w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-left transition-all duration-200 shrink-0 border cursor-target ${
                                isActive 
                                    ? 'bg-white/[0.06] text-white border-white/10 shadow-[0_0_15px_rgba(255,255,255,0.03)] font-bold' 
                                    : 'text-slate-400 border-transparent hover:text-white hover:bg-white/[0.02]'
                            }`}
                        >
                            <div className="flex items-center space-x-3">
                                <Icon size={16} className={isActive ? 'text-cyan-400' : 'text-slate-500'} />
                                <span className="text-xs">{s.title}</span>
                            </div>
                            {isActive && (
                                <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full shadow-[0_0_8px_rgba(34,211,238,0.8)] shrink-0 hidden md:block"></span>
                            )}
                        </button>
                    );
                })}
            </aside>

            {/* Content */}
            <main className="flex-1 overflow-y-auto p-6 md:p-12 custom-scrollbar bg-black/10">
                <div className="max-w-3xl space-y-12">
                    {activeSection === 'overview' && (
                        <article className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <h1 className="text-3xl font-extrabold text-white uppercase tracking-tight leading-none" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Pulse-Track Overview</h1>
                            <p className="text-slate-300 text-base md:text-lg leading-relaxed max-w-2xl">
                                Pulse-Track is a high-performance, real-time analytics engine designed for technical teams who need total visibility into product telemetry without the bloat of traditional SaaS suites.
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12 pt-4 border-t border-white/5">
                                <div className="space-y-4">
                                    <h3 className="text-sm font-bold text-white uppercase tracking-widest flex items-center space-x-2">
                                        <CheckCircle2 size={16} className="text-cyan-400" />
                                        <span>What it solves</span>
                                    </h3>
                                    <ul className="text-xs text-slate-400 space-y-3 pl-1">
                                        <li className="flex items-start space-x-2">
                                            <span className="text-cyan-500/80">•</span>
                                            <span>High-latency ingestion in legacy systems.</span>
                                        </li>
                                        <li className="flex items-start space-x-2">
                                            <span className="text-cyan-500/80">•</span>
                                            <span>Opaque data ownership and expensive seat costs.</span>
                                        </li>
                                        <li className="flex items-start space-x-2">
                                            <span className="text-cyan-500/80">•</span>
                                            <span>Broken identity mapping across anonymous sessions.</span>
                                        </li>
                                    </ul>
                                </div>
                                <div className="space-y-4">
                                    <h3 className="text-sm font-bold text-white uppercase tracking-widest flex items-center space-x-2">
                                        <AlertTriangle size={16} className="text-slate-500" />
                                        <span>What it is NOT</span>
                                    </h3>
                                    <ul className="text-xs text-slate-400 space-y-3 pl-1">
                                        <li className="flex items-start space-x-2">
                                            <span className="text-slate-600">•</span>
                                            <span>A marketing automation tool for email blasting.</span>
                                        </li>
                                        <li className="flex items-start space-x-2">
                                            <span className="text-slate-600">•</span>
                                            <span>A data warehouse for long-term cold storage.</span>
                                        </li>
                                        <li className="flex items-start space-x-2">
                                            <span className="text-slate-600">•</span>
                                            <span>A drag-and-drop website builder.</span>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </article>
                    )}

                    {activeSection === 'concepts' && (
                        <article className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <h1 className="text-3xl font-extrabold text-white uppercase tracking-tight leading-none" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Core Concepts</h1>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {[
                                    { title: 'Project', body: 'The top-level isolation unit. Data never leaks between projects. Each project has a unique Public Key.' },
                                    { title: 'Event', body: 'A discrete action taken by a user. Immutable, timestamped, and structured in snake_case.' },
                                    { title: 'Identity Stitching', body: 'The process of merging anonymous history with known user profiles after they log in or sign up.' }
                                ].map((c, i) => (
                                    <div key={i} className={`p-6 bg-white/[0.02] border border-white/5 rounded-2xl hover:border-white/20 hover:bg-white/[0.04] transition-all duration-300 relative group overflow-hidden ${i === 2 ? 'md:col-span-2' : ''}`}>
                                        <div className="absolute top-0 left-0 w-[2px] h-0 bg-cyan-500 group-hover:h-full transition-all duration-300"></div>
                                        <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-2" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>{c.title}</h4>
                                        <p className="text-xs text-slate-400 leading-relaxed">{c.body}</p>
                                    </div>
                                ))}
                            </div>
                        </article>
                    )}

                    {activeSection === 'quickstart' && (
                        <article className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <h1 className="text-3xl font-extrabold text-white uppercase tracking-tight leading-none" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Quick Start</h1>
                            <div className="space-y-6">
                                <div className="space-y-3">
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">1. Installation</h3>
                                    <CodeBlock code="npm install @pulse-track/sdk" language="bash" />
                                </div>
                                <div className="space-y-3">
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">2. Initialization</h3>
                                    <CodeBlock code={`import { analytics } from '@pulse-track/sdk';\n\nanalytics.init('YOUR_PUBLIC_KEY');`} language="javascript" />
                                </div>
                                <div className="space-y-3">
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">3. Tracking</h3>
                                    <CodeBlock code={`analytics.track('user_signed_up', {\n  plan: 'premium',\n  source: 'referral'\n});`} language="javascript" />
                                </div>
                            </div>
                        </article>
                    )}

                    {activeSection === 'events' && (
                        <article className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <h1 className="text-3xl font-extrabold text-white uppercase tracking-tight leading-none" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Event Design Guide</h1>
                            
                            <div className="bg-white/[0.02] border border-cyan-500/10 p-6 rounded-2xl flex items-start space-x-4">
                                <Shield className="text-cyan-400 shrink-0 mt-0.5" size={20} />
                                <div>
                                    <h4 className="text-white font-extrabold text-sm mb-1 uppercase tracking-wider" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Strict Metadata Rule</h4>
                                    <p className="text-xs text-slate-400 leading-relaxed">
                                        Pulse-Track enforces snake_case and verb_object formatting. Invalid event names will be rejected by the ingestion gateway.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="p-6 bg-white/[0.02] border border-green-500/10 rounded-2xl">
                                    <h4 className="text-green-400 font-extrabold text-xs uppercase mb-4 flex items-center space-x-2">
                                        <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                                        <span>Good Design ✓</span>
                                    </h4>
                                    <ul className="text-xs text-slate-300 space-y-3 font-mono">
                                        <li className="flex items-center space-x-2"><span className="text-green-400/80 font-bold">✓</span><span>user_signed_up</span></li>
                                        <li className="flex items-center space-x-2"><span className="text-green-400/80 font-bold">✓</span><span>project_created</span></li>
                                        <li className="flex items-center space-x-2"><span className="text-green-400/80 font-bold">✓</span><span>invoice_paid</span></li>
                                    </ul>
                                </div>
                                <div className="p-6 bg-white/[0.02] border border-rose-500/10 rounded-2xl opacity-60">
                                    <h4 className="text-rose-400 font-extrabold text-xs uppercase mb-4 flex items-center space-x-2">
                                        <span className="w-1.5 h-1.5 bg-rose-400 rounded-full"></span>
                                        <span>Bad Design ✗</span>
                                    </h4>
                                    <ul className="text-xs text-slate-400 space-y-3 font-mono">
                                        <li className="flex items-center space-x-2"><span className="text-rose-400/80 font-bold">✗</span><span>UserSignedUp</span></li>
                                        <li className="flex items-center space-x-2"><span className="text-rose-400/80 font-bold">✗</span><span>Click_Submit_Button</span></li>
                                        <li className="flex items-center space-x-2"><span className="text-rose-400/80 font-bold">✗</span><span>new-item</span></li>
                                    </ul>
                                </div>
                            </div>

                            <div className="space-y-4 pt-6 border-t border-white/5 text-xs text-slate-400 leading-relaxed">
                                <p><strong className="text-white">Track Decisions:</strong> Don't track every pixel hover. Track meaningful user intent.</p>
                                <p><strong className="text-white">Properties:</strong> Include as much context as possible. Properties in Pulse-Track are indexed JSONB fields.</p>
                                <p><strong className="text-white">Versioning:</strong> Use `event_version` instead of renaming events to maintain historical continuity.</p>
                            </div>
                        </article>
                    )}

                    {activeSection === 'identity' && (
                        <article className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <h1 className="text-3xl font-extrabold text-white uppercase tracking-tight leading-none" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Identity Handling</h1>
                            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
                                Pulse-Track uses a shadow identity model. Every user begins as an anonymous ID stored in local browser state.
                            </p>
                            <div className="space-y-4">
                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">The Identify Call</h3>
                                <CodeBlock code="analytics.identify('uuid-from-your-db');" language="javascript" />
                                <div className="p-4 rounded-xl border border-white/5 bg-white/[0.01] flex items-start space-x-3">
                                    <Info className="text-cyan-400 shrink-0 mt-0.5" size={16} />
                                    <p className="text-xs text-slate-400 leading-relaxed italic">
                                        This call links the current anonymous session (and all preceding events) to a permanent record in your system.
                                    </p>
                                </div>
                            </div>
                        </article>
                    )}

                    {activeSection === 'analytics' && (
                        <article className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <h1 className="text-3xl font-extrabold text-white uppercase tracking-tight leading-none" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Analytics Explained</h1>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {[
                                    { title: 'Funnels', body: 'Measure step-by-step conversion. Perfect for onboarding or checkout flows.' },
                                    { title: 'Segmentation', body: 'Drill down into events by properties like browser, version, or plan.' },
                                    { title: 'Retention', body: 'Understand loyal behavior. Measure how often users return over time.' }
                                ].map((item, i) => (
                                    <div key={i} className="p-6 bg-white/[0.02] border border-white/5 rounded-2xl hover:border-white/20 hover:bg-white/[0.04] transition-all duration-300">
                                        <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-3" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>{item.title}</h4>
                                        <p className="text-xs text-slate-400 leading-relaxed">{item.body}</p>
                                    </div>
                                ))}
                            </div>
                        </article>
                    )}

                    {activeSection === 'mistakes' && (
                        <article className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <h1 className="text-3xl font-extrabold text-white uppercase tracking-tight leading-none" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>Common Mistakes</h1>
                            <div className="space-y-4">
                                {[
                                    { t: 'Tracking too much', b: 'Measuring everything is measuring nothing. Focus on 10-15 core events.' },
                                    { t: 'Mixing Environments', b: 'Sending test data to your production project ruins your growth metrics.' },
                                    { t: 'Low Property Detail', b: 'Without properties, you cannot segment data to find why users are leaving.' }
                                ].map((m, i) => (
                                    <div key={i} className="flex items-start space-x-4 p-5 border-l-2 border-cyan-500 bg-white/[0.02] rounded-r-2xl hover:bg-white/[0.03] transition-colors duration-200">
                                        <AlertTriangle size={20} className="text-cyan-400 shrink-0" />
                                        <div>
                                            <h4 className="text-sm font-bold text-white uppercase tracking-wider" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>{m.t}</h4>
                                            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{m.b}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </article>
                    )}
                </div>
            </main>
        </div>
    );
};

export default DocsView;
