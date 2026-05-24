import React from 'react';
import { Clock, Hash, Tag, Activity } from 'lucide-react';

const eventTypeColor = (name = '') => {
    if (name.includes('page'))     return { bg: 'rgba(99,102,241,0.1)',  text: '#a78bfa', border: 'rgba(99,102,241,0.2)' };
    if (name.includes('click'))    return { bg: 'rgba(6,182,212,0.1)',   text: '#22d3ee', border: 'rgba(6,182,212,0.2)' };
    if (name.includes('sign'))     return { bg: 'rgba(34,197,94,0.1)',   text: '#4ade80', border: 'rgba(34,197,94,0.2)' };
    if (name.includes('purchase') || name.includes('checkout'))
                                   return { bg: 'rgba(234,179,8,0.1)',   text: '#facc15', border: 'rgba(234,179,8,0.2)' };
    return { bg: 'rgba(148,163,184,0.08)', text: '#94a3b8', border: 'rgba(148,163,184,0.15)' };
};

const EventTable = ({ events }) => (
    <div className="w-full">
        <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.02)' }}>
                        {[
                            { icon: Tag,      label: 'Event Identity' },
                            { icon: Hash,     label: 'Occurrences' },
                            { icon: Clock,    label: 'Last Seen' },
                        ].map(({ icon: Icon, label }) => (
                            <th key={label} className="px-6 py-3.5">
                                <div className="flex items-center gap-2 text-[9px] font-bold text-slate-600 uppercase tracking-widest">
                                    <Icon size={11} />
                                    <span>{label}</span>
                                </div>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {events.length > 0 ? (
                        events.map((event) => {
                            const colors = eventTypeColor(event.event_name);
                            return (
                                <tr
                                    key={event.event_name}
                                    className="group transition-all duration-150"
                                    style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                >
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            {/* Live dot */}
                                            <div className="w-1.5 h-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                                                style={{ background: colors.text, boxShadow: `0 0 6px ${colors.text}` }} />
                                            {/* Badge */}
                                            <span
                                                className="text-[11px] font-bold font-mono tracking-tight px-2.5 py-1 rounded-lg border"
                                                style={{ background: colors.bg, color: colors.text, borderColor: colors.border }}
                                            >
                                                {event.event_name}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-bold text-white tabular-nums">
                                                {event.count.toLocaleString()}
                                            </span>
                                            <div className="h-1 w-12 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                                                <div className="h-full rounded-full"
                                                    style={{ width: `${Math.min(100, (event.count / 100) * 100)}%`, background: 'linear-gradient(90deg,#3b82f6,#06b6d4)' }} />
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-[11px] text-slate-600 font-mono">
                                            {new Date(event.last_seen).toLocaleString()}
                                        </span>
                                    </td>
                                </tr>
                            );
                        })
                    ) : (
                        <tr>
                            <td colSpan="3" className="px-6 py-20 text-center">
                                <div className="flex flex-col items-center">
                                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 border"
                                        style={{ background: 'rgba(59,130,246,0.06)', borderColor: 'rgba(59,130,246,0.12)' }}>
                                        <Activity size={20} className="text-slate-600" />
                                    </div>
                                    <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">
                                        No telemetry recorded in this slice
                                    </p>
                                    <p className="text-[11px] text-slate-700 mt-1">Trigger events using the SDK simulator</p>
                                </div>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    </div>
);

export default EventTable;
