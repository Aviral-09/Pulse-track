import React from 'react';

const StatCard = ({ title, value, icon: Icon, subtitle, accent = '#9fe7bd' }) => {
    return (
        <div
            className="relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-[18px] border p-5 transition-all duration-300 hover:-translate-y-0.5"
            style={{
                background: 'linear-gradient(145deg, rgba(20,27,34,.92), rgba(13,18,24,.96))',
                borderColor: 'rgba(255,255,255,0.075)',
                boxShadow: '0 12px 36px rgba(0,0,0,.14)',
            }}
        >
            <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500">{title}</p>
                <div className="flex h-8 w-8 items-center justify-center rounded-[10px] border" style={{ color: accent, background: `${accent}12`, borderColor: `${accent}20` }}>
                    <Icon size={15} strokeWidth={1.8} />
                </div>
            </div>
            <div className="mt-5">
                <div className="text-[32px] leading-none font-semibold tracking-[-.055em] text-slate-50 tabular-nums">{typeof value === 'number' ? value.toLocaleString() : (value ?? '—')}</div>
                {subtitle && <p className="mt-2.5 text-[11px] text-slate-500">{subtitle}</p>}
            </div>
        </div>
    );
};

export default StatCard;
