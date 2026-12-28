import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import axios from 'axios';
import {
    RefreshCw,
    Calendar,
    ChevronDown,
    Database,
    Users,
    Menu,
    Check,
    Activity,
} from 'lucide-react';

/* ─── Custom Dropdown — portal-based so it escapes overflow:hidden parents ── */
const DropdownSelect = ({ icon: Icon, options, value, onChange, minWidth = 90 }) => {
    const [open, setOpen] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
    const btnRef = useRef(null);
    const panelRef = useRef(null);

    // Recalculate position every time it opens
    useEffect(() => {
        if (open && btnRef.current) {
            const r = btnRef.current.getBoundingClientRect();
            setCoords({ top: r.bottom + 8, left: r.left, width: r.width });
        }
    }, [open]);

    // Close on outside click
    useEffect(() => {
        if (!open) return;
        const handler = (e) => {
            if (
                btnRef.current && !btnRef.current.contains(e.target) &&
                panelRef.current && !panelRef.current.contains(e.target)
            ) setOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open]);

    // Close on scroll/resize so it doesn't drift
    useEffect(() => {
        if (!open) return;
        const close = () => setOpen(false);
        window.addEventListener('scroll', close, true);
        window.addEventListener('resize', close);
        return () => { window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close); };
    }, [open]);

    const selected = options.find(o => String(o.value) === String(value)) || options[0];
    const panelWidth = Math.max(minWidth, 160);

    const panel = open ? ReactDOM.createPortal(
        <div
            ref={panelRef}
            style={{
                position: 'fixed',
                top: coords.top,
                left: coords.left,
                zIndex: 99999,
                width: panelWidth,
                background: 'rgba(15,20,26,0.99)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 16,
                boxShadow: '0 24px 64px rgba(0,0,0,0.8), 0 0 0 1px rgba(159,231,189,0.05)',
                backdropFilter: 'blur(28px)',
                WebkitBackdropFilter: 'blur(28px)',
                maxHeight: 360,
                overflowY: 'auto',
                overflowX: 'hidden',
                animation: 'ddFadeIn 0.15s ease',
                scrollbarWidth: 'thin',
                scrollbarColor: 'rgba(255,255,255,0.1) transparent',
            }}
        >
            <div style={{ padding: '6px 0' }}>
                {options.map((opt) => {
                    const isActive = String(opt.value) === String(value);
                    return (
                        <button
                            key={opt.value}
                            onClick={() => { onChange(opt.value); setOpen(false); }}
                            style={{
                                width: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '9px 16px',
                                background: isActive ? 'rgba(143,224,180,0.09)' : 'transparent',
                                color: isActive ? '#b9edce' : '#94a3b8',
                                fontSize: 12,
                                fontWeight: isActive ? 700 : 500,
                                border: 'none',
                                cursor: 'pointer',
                                textAlign: 'left',
                                transition: 'background 0.15s, color 0.15s',
                                whiteSpace: 'nowrap',
                            }}
                            onMouseEnter={e => { e.currentTarget.style.background = isActive ? 'rgba(143,224,180,0.12)' : 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#fff'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = isActive ? 'rgba(143,224,180,0.09)' : 'transparent'; e.currentTarget.style.color = isActive ? '#b9edce' : '#94a3b8'; }}
                        >
                            <span>{opt.label}</span>
                            {isActive && <Check size={11} style={{ color: '#9fe7bd', flexShrink: 0 }} />}
                        </button>
                    );
                })}
            </div>
        </div>,
        document.body
    ) : null;

    return (
        <>
            <button
                ref={btnRef}
                onClick={() => setOpen(o => !o)}
                className="flex items-center gap-2 rounded-full px-3.5 py-1.5 border transition-all duration-200 select-none"
                style={{
                    background: open ? 'rgba(143,224,180,0.08)' : 'rgba(255,255,255,0.035)',
                    borderColor: open ? 'rgba(143,224,180,0.24)' : 'rgba(255,255,255,0.075)',
                    boxShadow: open ? '0 0 12px rgba(143,224,180,0.06)' : 'none',
                    minWidth,
                    backdropFilter: 'blur(12px)',
                }}
            >
                {Icon && <Icon size={11} className="text-slate-400 shrink-0" />}
                <span className="text-[11px] font-bold text-white whitespace-nowrap">{selected?.label}</span>
                <ChevronDown
                    size={10}
                    className="text-slate-500 shrink-0 transition-transform duration-200"
                    style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', marginLeft: 'auto' }}
                />
            </button>
            {panel}
        </>
    );
};

import { getAuthHeader } from '../utils/auth';

/* ─── Topbar ─────────────────────────────────────────────────────────────────── */
const Topbar = ({
    pageTitle,
    loading,
    onSync,
    projects,
    currentProject,
    onProjectChange,
    timeRange,
    onTimeRangeChange,
    selectedCohort,
    onCohortChange,
    onToggleSidebar
}) => {
    const [usage, setUsage] = useState(null);
    const [cohorts, setCohorts] = useState([]);

    useEffect(() => {
        if (currentProject?.id) {
            axios.get(`/api/v1/analytics/usage?project_id=${currentProject.id}`, { headers: getAuthHeader() })
                .then(res => setUsage(res.data || null))
                .catch(() => setUsage(null));

            axios.get(`/api/v1/cohorts?project_id=${currentProject.id}`, { headers: getAuthHeader() })
                .then(res => setCohorts(Array.isArray(res.data) ? res.data : []))
                .catch(() => setCohorts([]));
        } else {
            setCohorts([]);
        }
    }, [currentProject]);

    const usagePercent = usage
        ? Math.min(Math.round((usage.current_month_events / Math.max(usage.usage_limit_events, 1)) * 100), 100)
        : 0;

    const projectOptions = projects.map(p => ({ value: String(p.id), label: p.name }));
    const cohortOptions = [
        { value: '', label: 'All Users' },
        ...cohorts.map(c => ({ value: String(c.id), label: c.name })),
    ];
    const timeOptions = [
        { value: '1h',   label: 'Last 1 hour' },
        { value: '6h',   label: 'Last 6 hours' },
        { value: '24h',  label: 'Last 24 hours' },
        { value: '3d',   label: 'Last 3 days' },
        { value: '7d',   label: 'Last 7 days' },
        { value: '14d',  label: 'Last 14 days' },
        { value: '30d',  label: 'Last 30 days' },
        { value: '90d',  label: 'Last 90 days' },
        { value: '180d', label: 'Last 6 months' },
        { value: '365d', label: 'Last 1 year' },
    ];

    return (
        <>
            <style>{`
                @keyframes ddFadeIn {
                    from { opacity: 0; transform: translateY(-6px) scale(0.97); }
                    to   { opacity: 1; transform: translateY(0) scale(1); }
                }
            `}</style>

            <header
                className="flex flex-col lg:flex-row w-full lg:items-center justify-between gap-3 py-3 px-4 lg:px-6 shrink-0 lg:h-[64px]"
                style={{
                    background: 'rgba(9,13,18,0.84)',
                    backdropFilter: 'blur(18px)',
                    borderBottom: '1px solid rgba(255,255,255,0.065)',
                }}
            >
                {/* Left */}
                <div className="flex flex-col md:flex-row md:items-center gap-3 flex-1">
                    <div className="flex items-center justify-between w-full md:w-auto">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={onToggleSidebar}
                                className="p-2 rounded-xl lg:hidden transition-all border"
                                style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}
                            >
                                <Menu size={14} />
                            </button>
                            <h1 className="text-[15px] font-semibold tracking-[-.02em] text-white whitespace-nowrap select-none">
                                {pageTitle}
                            </h1>
                        </div>
                        {/* Mobile sync/bell */}
                        <div className="flex items-center gap-2 md:hidden">
                            <button
                                onClick={onSync}
                                className={`p-2 rounded-xl border transition-all text-slate-400 ${loading ? 'animate-spin' : ''}`}
                                style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.08)' }}
                            >
                                <RefreshCw size={12} />
                            </button>
                        </div>
                    </div>

                    {/* Pill filters */}
                    <div className="flex flex-wrap items-center gap-2">
                        <DropdownSelect
                            icon={Database}
                            options={projectOptions}
                            value={String(currentProject?.id || '')}
                            onChange={val => onProjectChange(projects.find(p => String(p.id) === val))}
                            minWidth={120}
                        />
                        <DropdownSelect
                            icon={Users}
                            options={cohortOptions}
                            value={selectedCohort || ''}
                            onChange={onCohortChange}
                            minWidth={110}
                        />
                        <DropdownSelect
                            icon={Calendar}
                            options={timeOptions}
                            value={timeRange}
                            onChange={onTimeRangeChange}
                            minWidth={120}
                        />

                        {/* Capacity meter */}
                        {usage && (
                            <div className="hidden lg:flex items-center gap-3 pl-3 ml-1 border-l" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
                                <div className="flex flex-col w-20">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-[8px] font-bold text-slate-600 uppercase tracking-widest">Capacity</span>
                                        <span className="text-[8px] font-bold text-blue-400">{usagePercent}%</span>
                                    </div>
                                    <div className="w-full h-0.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                                        <div
                                            className="h-full rounded-full transition-all duration-1000"
                                            style={{
                                                width: `${usagePercent}%`,
                                                background: 'linear-gradient(90deg,#3b82f6,#06b6d4)',
                                                boxShadow: '0 0 6px rgba(59,130,246,0.5)',
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right */}
                <div className="hidden md:flex items-center gap-3">
                    <div className="hidden lg:flex items-center gap-2 rounded-full px-3 py-1.5 border"
                        style={{ background: 'rgba(255,255,255,0.025)', borderColor: 'rgba(255,255,255,0.06)' }}>
                        <Activity size={11} className="text-emerald-200/70" />
                        <span className="text-[9px] font-semibold text-slate-400 tracking-[.1em] uppercase">Auto refresh · 30 sec</span>
                    </div>

                    {/* Sync */}
                    <button
                        onClick={onSync}
                        className={`p-2 rounded-full border transition-all text-slate-400 hover:text-white hover:border-blue-500/30 ${loading ? 'animate-spin' : ''}`}
                        style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.08)' }}
                        title="Refresh"
                    >
                        <RefreshCw size={12} />
                    </button>

                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-semibold text-slate-200 border border-white/10 bg-white/[.04]" title="Workspace account">PT</div>
                </div>
            </header>
        </>
    );
};

export default Topbar;
