import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    Zap,
    BarChart3,
    LineChart as LineChartIcon,
    Users,
    History,
    Settings,
    X,
    Activity,
    LogOut,
} from 'lucide-react';


/* ─── Sidebar ────────────────────────────────────────────────────────────────── */

const Sidebar = ({ activeTab, setActiveTab, enabledModules = [], isOpen, onClose }) => {
    const navigate = useNavigate();

    const allNavItems = [
        { id: 'overview',     label: 'Overview',        icon: LayoutDashboard, requiredModule: null },
        { id: 'events',       label: 'Real-time Events', icon: Zap,            requiredModule: 'events' },
        { id: 'funnel',       label: 'Funnel',           icon: BarChart3,       requiredModule: 'funnel' },
        { id: 'segmentation', label: 'Segmentation',     icon: LineChartIcon,   requiredModule: 'segmentation' },
        { id: 'retention',    label: 'Retention',        icon: Activity,        requiredModule: 'retention' },
        { id: 'cohorts',      label: 'Cohorts',          icon: Users,           requiredModule: 'custom' },
        { id: 'logs',         label: 'Audit Logs',       icon: History,         requiredModule: null },
        { id: 'settings',     label: 'System Config',    icon: Settings,        requiredModule: null },
    ];

    const navItems = allNavItems.filter(item =>
        !item.requiredModule || enabledModules.includes(item.requiredModule)
    );

    const handleSignOut = () => {
        localStorage.removeItem('pulsetrack_sdk_installed');
        localStorage.removeItem('pulsetrack_anonymous_id');
        sessionStorage.clear();
        navigate('/');
    };

    return (
        <>
            {/* Mobile backdrop */}
            {isOpen && (
                <div
                    onClick={onClose}
                    className="fixed inset-0 z-40 lg:hidden"
                    style={{ background: 'rgba(2,6,23,0.75)', backdropFilter: 'blur(4px)' }}
                />
            )}

            <nav
                className={`Sidebar_sidebar fixed lg:static inset-y-0 left-0 transition-transform duration-300 z-50 lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
                style={{
                    background: 'rgba(10,14,23,0.9)',
                    backdropFilter: 'blur(24px)',
                    borderRight: '1px solid rgba(255,255,255,0.06)',
                }}
            >
                {/* Logo */}
                <div className="h-[72px] flex items-center justify-between px-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                    <button
                        onClick={() => {
                            if (window.innerWidth < 1024) onClose();
                            else navigate('/');
                        }}
                        className="flex items-center gap-3 group"
                    >
                        <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 group-hover:scale-110"
                            style={{ background: 'linear-gradient(135deg, #3b82f6, #06b6d4)', boxShadow: '0 0 12px rgba(59,130,246,0.4)' }}>
                            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                        </div>
                        <span className="text-base font-extrabold tracking-tight uppercase text-white"
                            style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>PulseTrack</span>
                    </button>
                    <button onClick={onClose} className="lg:hidden text-slate-500 hover:text-white transition-colors p-1">
                        <X size={18} />
                    </button>
                </div>

                {/* Nav items */}
                <div className="flex-1 py-6 px-3 space-y-0.5 overflow-y-auto overflow-x-hidden">
                    <p className="text-[9px] font-bold uppercase tracking-widest text-slate-600 px-3 mb-4">
                        Analytics Suite
                    </p>
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => { setActiveTab(item.id); if (window.innerWidth < 1024) onClose(); }}
                                className="w-full group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 relative overflow-hidden"
                                style={{
                                    background: isActive ? 'rgba(59,130,246,0.12)' : 'transparent',
                                    border: isActive ? '1px solid rgba(59,130,246,0.2)' : '1px solid transparent',
                                    color: isActive ? '#ffffff' : 'rgba(148,163,184,0.8)',
                                }}
                                onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
                                onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                            >
                                {isActive && (
                                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 rounded-full"
                                        style={{ background: 'linear-gradient(180deg, #3b82f6, #06b6d4)', boxShadow: '0 0 8px rgba(59,130,246,0.6)' }} />
                                )}
                                <Icon size={16} className="shrink-0 transition-colors duration-200"
                                    style={{ color: isActive ? '#60a5fa' : 'rgba(100,116,139,0.9)' }} />
                                <span className="text-xs font-semibold">{item.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* User section — always visible */}
                <div className="p-3 mt-auto space-y-1.5" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    {/* User info card */}
                    <div
                        className="flex items-center gap-3 p-2.5 rounded-xl"
                        style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}
                    >
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                            style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)', boxShadow: '0 0 10px rgba(59,130,246,0.3)' }}>
                            AV
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-white truncate">Senior Analyst</p>
                            <p className="text-[10px] text-slate-500 truncate">V1.0.4-stable</p>
                        </div>
                        <div className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0"
                            style={{ boxShadow: '0 0 6px rgba(74,222,128,0.6)' }} />
                    </div>

                    {/* Sign out button — always visible */}
                    <button
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all duration-200 group"
                        style={{
                            background: 'rgba(239,68,68,0.06)',
                            border: '1px solid rgba(239,68,68,0.12)',
                            color: '#f87171',
                        }}
                        onMouseEnter={e => {
                            e.currentTarget.style.background = 'rgba(239,68,68,0.12)';
                            e.currentTarget.style.borderColor = 'rgba(239,68,68,0.25)';
                        }}
                        onMouseLeave={e => {
                            e.currentTarget.style.background = 'rgba(239,68,68,0.06)';
                            e.currentTarget.style.borderColor = 'rgba(239,68,68,0.12)';
                        }}
                    >
                        <LogOut size={14} className="shrink-0" />
                        <span className="text-xs font-semibold">Sign out</span>
                    </button>
                </div>
            </nav>
        </>
    );
};

export default Sidebar;
