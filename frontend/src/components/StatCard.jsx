import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

const StatCard = ({ title, value, icon: Icon, change, subtitle, glowColor = 'rgba(59,130,246,0.15)' }) => {
    const isPositive = change && !change.startsWith('-');

    const handleMouseMove = (e) => {
        const { currentTarget, clientX, clientY } = e;
        const rect = currentTarget.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        currentTarget.style.setProperty('--mouse-x', `${x}px`);
        currentTarget.style.setProperty('--mouse-y', `${y}px`);
    };

    return (
        <div
            className="relative flex flex-col justify-between overflow-hidden rounded-2xl border p-6 group transition-all duration-500 cursor-default"
            onMouseMove={handleMouseMove}
            style={{
                background: 'rgba(10,14,23,0.6)',
                backdropFilter: 'blur(20px)',
                borderColor: 'rgba(255,255,255,0.06)',
                boxShadow: '0 4px 30px rgba(0,0,0,0.3)',
            }}
        >
            {/* Mouse-follow glow */}
            <div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ background: `radial-gradient(300px circle at var(--mouse-x,0px) var(--mouse-y,0px), ${glowColor}, transparent 70%)` }}
            />
            {/* Top border glow on hover */}
            <div className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                style={{ background: 'linear-gradient(90deg, transparent, rgba(59,130,246,0.4), transparent)' }} />

            {/* Header row */}
            <div className="flex items-start justify-between mb-5 relative z-10">
                <div
                    className="p-2.5 rounded-xl border transition-all duration-300 group-hover:scale-110 group-hover:border-blue-500/30"
                    style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.07)' }}
                >
                    <Icon size={18} className="text-slate-300 group-hover:text-blue-400 transition-colors" />
                </div>
                {change && (
                    <div className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        isPositive
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}>
                        {isPositive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                        <span>{change}</span>
                    </div>
                )}
            </div>

            {/* Value */}
            <div className="relative z-10">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1.5">{title}</p>
                <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-white tracking-tight" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
                        {value != null ? value.toLocaleString() : '0'}
                    </span>
                    {subtitle && (
                        <span className="text-[10px] text-slate-500 font-medium uppercase tracking-tight">{subtitle}</span>
                    )}
                </div>
            </div>

            {/* Bottom progress bar */}
            <div className="mt-5 h-px w-full relative z-10" style={{ background: 'rgba(255,255,255,0.05)' }}>
                <div
                    className="h-full transition-all duration-1000"
                    style={{
                        width: `${Math.max(8, Math.min(100, (value / 500) * 100))}%`,
                        background: isPositive
                            ? 'linear-gradient(90deg, #3b82f6, #06b6d4)'
                            : 'rgba(239,68,68,0.5)',
                        boxShadow: isPositive ? '0 0 8px rgba(59,130,246,0.4)' : 'none',
                    }}
                />
            </div>
        </div>
    );
};

export default StatCard;
