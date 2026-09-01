import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
    Activity,
    Users,
    Zap,
    BarChart3,
    Info,
    Settings,
    LineChart as LineChartIcon,
    RotateCcw,
    TrendingUp,
    Sparkles
} from 'lucide-react';

import AppShell from './components/AppShell';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import StatCard from './components/StatCard';
import FunnelView from './components/FunnelView';
import EventTable from './components/EventTable';
import DemoActions from './components/DemoActions';
import SegmentationView from './components/SegmentationView';
import RetentionView from './components/RetentionView';
import CohortsView from './components/CohortsView';
import SDKGate, { isSdkInstalled, markSdkInstalled } from './components/SDKGate';

import { useAnalytics } from './hooks/useAnalytics';
import { analytics } from './sdk/analytics';
import { getAuthHeader } from './utils/auth';

/* ─── Shared glass card wrapper ─────────────────────────────────────────────── */
const GlassCard = ({ children, className = '', onMouseMove, style = {} }) => (
    <div
        className={`relative overflow-hidden rounded-2xl border group transition-all duration-500 ${className}`}
        onMouseMove={onMouseMove}
        style={{
            background: 'rgba(10,14,23,0.6)',
            backdropFilter: 'blur(20px)',
            borderColor: 'rgba(255,255,255,0.06)',
            boxShadow: '0 4px 30px rgba(0,0,0,0.3)',
            ...style,
        }}
    >
        {/* Top edge shimmer on hover */}
        <div className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(59,130,246,0.3), transparent)' }} />
        {children}
    </div>
);

/* ─── Section header ─────────────────────────────────────────────────────────── */
const SectionLabel = ({ children, badge }) => (
    <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">{children}</h3>
        {badge && (
            <span className="text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border"
                style={{ color: '#60a5fa', borderColor: 'rgba(59,130,246,0.2)', background: 'rgba(59,130,246,0.08)' }}>
                {badge}
            </span>
        )}
    </div>
);

/* ─── Mouse glow overlay ─────────────────────────────────────────────────────── */
const MouseGlow = ({ color = 'rgba(59,130,246,0.06)', size = 500 }) => (
    <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{ background: `radial-gradient(${size}px circle at var(--mouse-x,50%) var(--mouse-y,50%), ${color}, transparent 70%)` }}
    />
);

/* ─── Background decoration ─────────────────────────────────────────────────── */
const BgDecorations = () => (
    <>
        {/* Dot grid */}
        <div className="fixed inset-0 pointer-events-none z-0"
            style={{ background: 'linear-gradient(to right,rgba(255,255,255,0.018) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,0.018) 1px,transparent 1px)', backgroundSize: '50px 50px' }} />
        {/* Ambient glows */}
        <div className="fixed top-[-10%] left-[30%] w-[700px] h-[700px] rounded-full pointer-events-none z-0"
            style={{ background: 'radial-gradient(circle, rgba(29,78,216,0.08) 0%, transparent 70%)', filter: 'blur(0px)' }} />
        <div className="fixed bottom-[-5%] right-[10%] w-[500px] h-[500px] rounded-full pointer-events-none z-0"
            style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.05) 0%, transparent 70%)' }} />
    </>
);

/* ─── Empty / coming soon view ───────────────────────────────────────────────── */
const ComingSoon = ({ icon: Icon, title, desc }) => (
    <GlassCard className="flex flex-col items-center justify-center py-32 border-dashed animate-in zoom-in-95 duration-500">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6 border"
            style={{ background: 'rgba(59,130,246,0.08)', borderColor: 'rgba(59,130,246,0.15)' }}>
            <Icon size={28} className="text-blue-400" />
        </div>
        <h3 className="text-base font-extrabold text-white mb-2" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>{title}</h3>
        <p className="text-sm text-slate-500 text-center max-w-xs">{desc}</p>
    </GlassCard>
);

/* ─── Dashboard ──────────────────────────────────────────────────────────────── */
const Dashboard = () => {
    const [projects, setProjects] = useState([]);
    const [selectedProject, setSelectedProject] = useState(null);
    const [timeRange, setTimeRange] = useState('24h');
    const [selectedCohort, setSelectedCohort] = useState('');
    const [activeTab, setActiveTab] = useState('overview');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [sdkInstalled, setSdkInstalled] = useState(isSdkInstalled);

    const handleSdkConfirm = () => { markSdkInstalled(); setSdkInstalled(true); };

    const handleCardMouseMove = useCallback((e) => {
        const { currentTarget, clientX, clientY } = e;
        const rect = currentTarget.getBoundingClientRect();
        currentTarget.style.setProperty('--mouse-x', `${clientX - rect.left}px`);
        currentTarget.style.setProperty('--mouse-y', `${clientY - rect.top}px`);
    }, []);

    useEffect(() => {
        axios.get('/api/v1/analytics/projects', { headers: getAuthHeader() })
            .then(res => {
                if (Array.isArray(res.data) && res.data.length > 0) {
                    setProjects(res.data);
                    setSelectedProject(res.data[0]);
                } else {
                    const fallback = [
                        { id: '78aedd6a-99c8-46cd-a4ae-552dde245911', name: 'Demo Project', public_key: '78aedd6a-99c8-46cd-a4ae-552dde245911', enabled_modules: ['events', 'funnel', 'retention', 'segmentation'] }
                    ];
                    setProjects(fallback);
                    setSelectedProject(fallback[0]);
                }
            })
            .catch(err => {
                console.error('[Dashboard] Projects fetch error:', err);
                const fallback = [
                    { id: '78aedd6a-99c8-46cd-a4ae-552dde245911', name: 'Demo Project', public_key: '78aedd6a-99c8-46cd-a4ae-552dde245911', enabled_modules: ['events', 'funnel', 'retention', 'segmentation'] }
                ];
                setProjects(fallback);
                setSelectedProject(fallback[0]);
            });
    }, []);

    useEffect(() => {
        if (selectedProject?.public_key) {
            console.log('[Analytics] Initializing from selected project:', selectedProject.public_key);
            analytics.init(selectedProject.public_key);
            
            analytics.track('dashboard_opened', {
                project_id: selectedProject.id,
                project_name: selectedProject.name
            });
            console.log('[Analytics] Dashboard opened tracked');
        }
    }, [selectedProject]);

    const enabledModules = selectedProject?.enabled_modules
        ? (typeof selectedProject.enabled_modules === 'string'
            ? JSON.parse(selectedProject.enabled_modules)
            : selectedProject.enabled_modules)
        : ['events', 'funnel', 'retention', 'segmentation'];

    const { overview, events, funnel, retention, segmentation, loading, conversionRate, refetch, fetchSegmentation } = useAnalytics(
        selectedProject?.id, timeRange, 30000, enabledModules, selectedCohort
    );

    const isModuleEnabled = (m) => enabledModules.includes(m);

    const pageTitle = {
        overview: 'Overview', events: 'Real-time Events', funnel: 'Conversion Funnel',
        segmentation: 'Segmentation', retention: 'Retention', cohorts: 'User Cohorts',
        logs: 'Audit Logs', settings: 'System Config'
    }[activeTab];

    return (
        <AppShell>
            <BgDecorations />

            {/* SDK Gate */}
            {!sdkInstalled && (
                <SDKGate
                    projectKey={selectedProject?.public_key}
                    projectName={selectedProject?.name}
                    projectId={selectedProject?.id}
                    onConfirm={handleSdkConfirm}
                />
            )}

            <Sidebar
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                enabledModules={enabledModules}
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
            />

            <main className="shared_container relative z-10">
                <Topbar
                    pageTitle={pageTitle}
                    loading={loading}
                    onSync={refetch}
                    projects={projects}
                    currentProject={selectedProject}
                    onProjectChange={setSelectedProject}
                    timeRange={timeRange}
                    onTimeRangeChange={setTimeRange}
                    selectedCohort={selectedCohort}
                    onCohortChange={setSelectedCohort}
                    onToggleSidebar={() => setIsSidebarOpen(p => !p)}
                />

                <div className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.08) transparent' }}>
                    <div className="max-w-7xl mx-auto relative z-10">

                        {!selectedProject ? (
                            <div className="h-full flex items-center justify-center py-32">
                                <div className="text-center">
                                    <div className="w-10 h-10 rounded-full mx-auto mb-4 flex items-center justify-center"
                                        style={{ background: 'linear-gradient(135deg,#3b82f6,#06b6d4)', boxShadow: '0 0 20px rgba(59,130,246,0.4)' }}>
                                        <Zap size={16} className="text-white animate-pulse" />
                                    </div>
                                    <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Initializing Data Streams...</p>
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* ── OVERVIEW ─────────────────────────────────────── */}
                                {activeTab === 'overview' && (
                                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">

                                        {/* KPI row */}
                                        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                                            {isModuleEnabled('events') && (
                                                <StatCard title="Total Events" value={overview.total_events || 0} icon={Activity} change="+12.4%" subtitle={`${timeRange} window`} glowColor="rgba(59,130,246,0.12)" />
                                            )}
                                            {isModuleEnabled('engagement') && (
                                                <StatCard title="Unique Users" value={overview.unique_users || 0} icon={Users} change="+8.2%" subtitle="Distinct identity" glowColor="rgba(6,182,212,0.1)" />
                                            )}
                                            {isModuleEnabled('engagement') && (
                                                <StatCard title="Active Users" value={overview.active_users_24h || 0} icon={Zap} change="+21%" subtitle="Last 24 hours" glowColor="rgba(99,102,241,0.1)" />
                                            )}
                                            {isModuleEnabled('funnel') && (
                                                <StatCard title="Conversion %" value={conversionRate} icon={BarChart3} change={conversionRate > 5 ? '+2.1%' : '-0.5%'} subtitle="Funnel completion" glowColor="rgba(234,179,8,0.08)" />
                                            )}
                                        </section>

                                        {/* Funnel + Simulator row */}
                                        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                                            {isModuleEnabled('funnel') && (
                                                <GlassCard className="lg:col-span-8" onMouseMove={handleCardMouseMove}>
                                                    <MouseGlow />
                                                    <SectionLabel badge="Identity-Stitched">Conversion Pipeline</SectionLabel>
                                                    <FunnelView data={funnel} />
                                                </GlassCard>
                                            )}

                                            <div className="lg:col-span-4 flex flex-col gap-5">
                                                {/* Event Simulator */}
                                                <GlassCard onMouseMove={handleCardMouseMove} className="flex-1">
                                                    <MouseGlow />
                                                    <SectionLabel>Event Simulator</SectionLabel>
                                                    <div className="p-5">
                                                        <DemoActions onTrack={refetch} />
                                                    </div>
                                                </GlassCard>

                                                {/* Identity Guard */}
                                                <GlassCard onMouseMove={handleCardMouseMove}>
                                                    <MouseGlow color="rgba(99,102,241,0.06)" />
                                                    <div className="p-5 flex items-start gap-4">
                                                        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                                                            style={{ background: 'rgba(99,102,241,0.1)', borderColor: 'rgba(99,102,241,0.2)' }}>
                                                            <Info size={15} className="text-indigo-400" />
                                                        </div>
                                                        <div>
                                                            <h4 className="text-sm font-bold text-white mb-1.5">Identity Guard</h4>
                                                            <p className="text-xs text-slate-500 leading-relaxed">
                                                                Anonymous events are automatically linked to users upon identification using a stitching algorithm.
                                                            </p>
                                                        </div>
                                                    </div>
                                                </GlassCard>
                                            </div>
                                        </section>

                                        {/* Live Stream */}
                                        {isModuleEnabled('events') && (
                                            <GlassCard onMouseMove={handleCardMouseMove}>
                                                <MouseGlow />
                                                <SectionLabel badge="Live">Event Stream</SectionLabel>
                                                <EventTable events={events} />
                                            </GlassCard>
                                        )}
                                    </div>
                                )}

                                {/* ── EVENTS TAB ──────────────────────────────────── */}
                                {activeTab === 'events' && isModuleEnabled('events') && (
                                    <GlassCard onMouseMove={handleCardMouseMove} className="animate-in fade-in duration-300">
                                        <MouseGlow />
                                        <SectionLabel badge="Live">Real-time Event Stream</SectionLabel>
                                        <EventTable events={events} />
                                    </GlassCard>
                                )}

                                {/* ── FUNNEL TAB ──────────────────────────────────── */}
                                {activeTab === 'funnel' && isModuleEnabled('funnel') && (
                                    <GlassCard onMouseMove={handleCardMouseMove} className="animate-in fade-in duration-300">
                                        <MouseGlow />
                                        <SectionLabel badge="Identity-Stitched">Conversion Funnel</SectionLabel>
                                        <FunnelView data={funnel} />
                                    </GlassCard>
                                )}

                                {/* ── SEGMENTATION ────────────────────────────────── */}
                                {activeTab === 'segmentation' && isModuleEnabled('segmentation') && (
                                    <SegmentationView events={events} fetchSegmentation={fetchSegmentation} segmentation={segmentation} />
                                )}

                                {/* ── RETENTION ───────────────────────────────────── */}
                                {activeTab === 'retention' && (
                                    <RetentionView retention={retention} />
                                )}

                                {/* ── COHORTS ─────────────────────────────────────── */}
                                {activeTab === 'cohorts' && (
                                    <CohortsView projectId={selectedProject?.id} />
                                )}

                                {/* ── AUDIT LOGS ──────────────────────────────────── */}
                                {activeTab === 'logs' && (
                                    <ComingSoon
                                        icon={RotateCcw}
                                        title="Audit Logs"
                                        desc="Access restricted to platform administrators. Contact your admin for access."
                                    />
                                )}

                                {/* ── SETTINGS ────────────────────────────────────── */}
                                {activeTab === 'settings' && (
                                    <div className="max-w-2xl mx-auto animate-in fade-in duration-500">
                                        <GlassCard>
                                            <div className="p-8">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center border"
                                                        style={{ background: 'rgba(59,130,246,0.1)', borderColor: 'rgba(59,130,246,0.2)' }}>
                                                        <Settings size={18} className="text-blue-400" />
                                                    </div>
                                                    <div>
                                                        <h2 className="text-lg font-extrabold text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
                                                            Module Configuration
                                                        </h2>
                                                        <p className="text-xs text-slate-500">
                                                            Enable modules for {selectedProject.product_type || 'custom'} projects
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="px-8 pb-8 space-y-3">
                                                {[
                                                    { id: 'events',       label: 'Real-time Events',     desc: 'Live event stream and debugging', color: '#3b82f6' },
                                                    { id: 'funnel',       label: 'Conversion Funnels',   desc: 'Step-by-step conversion analysis', color: '#06b6d4' },
                                                    { id: 'retention',    label: 'Retention Cohorts',    desc: 'User engagement over time', color: '#8b5cf6' },
                                                    { id: 'segmentation', label: 'Segmentation',         desc: 'Breakdown by properties', color: '#f59e0b' },
                                                    { id: 'revenue',      label: 'Revenue Analytics',    desc: 'Purchase and LTV tracking', color: '#10b981' },
                                                    { id: 'engagement',   label: 'Deep Engagement',      desc: 'Session time and depth', color: '#ec4899' },
                                                ].map((module) => {
                                                    const isEnabled = enabledModules.includes(module.id);
                                                    return (
                                                        <div
                                                            key={module.id}
                                                            className="flex items-center justify-between p-4 rounded-xl border transition-all duration-200"
                                                            style={{
                                                                background: isEnabled ? 'rgba(59,130,246,0.05)' : 'rgba(255,255,255,0.02)',
                                                                borderColor: isEnabled ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.05)',
                                                            }}
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-2 h-2 rounded-full shrink-0"
                                                                    style={{ background: isEnabled ? module.color : 'rgba(100,116,139,0.4)', boxShadow: isEnabled ? `0 0 6px ${module.color}60` : 'none' }} />
                                                                <div>
                                                                    <h4 className={`text-sm font-bold ${isEnabled ? 'text-white' : 'text-slate-500'}`}>{module.label}</h4>
                                                                    <p className="text-[11px] text-slate-600 mt-0.5">{module.desc}</p>
                                                                </div>
                                                            </div>
                                                            <button
                                                                onClick={async () => {
                                                                    const newModules = isEnabled
                                                                        ? enabledModules.filter(m => m !== module.id)
                                                                        : [...enabledModules, module.id];
                                                                    setSelectedProject({ ...selectedProject, enabled_modules: newModules });
                                                                    try {
                                                                        await axios.patch(`/api/v1/analytics/projects/${selectedProject.id}/config`, { enabled_modules: newModules });
                                                                    } catch (e) { console.error('Failed to save config', e); }
                                                                }}
                                                                className="w-11 h-6 rounded-full transition-all relative shrink-0"
                                                                style={{ background: isEnabled ? 'linear-gradient(90deg,#3b82f6,#06b6d4)' : 'rgba(255,255,255,0.08)', boxShadow: isEnabled ? '0 0 10px rgba(59,130,246,0.3)' : 'none' }}
                                                            >
                                                                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-200 ${isEnabled ? 'left-6' : 'left-1'}`}
                                                                    style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.3)' }} />
                                                            </button>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </GlassCard>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </main>
        </AppShell>
    );
};

export default Dashboard;
