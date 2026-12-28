import React from 'react';
import { Clock3, Hash, Tag, Activity } from 'lucide-react';

const eventColor = (name = '') => {
    if (name.includes('page')) return ['rgba(139,212,220,.08)', '#9adce3', 'rgba(139,212,220,.15)'];
    if (name.includes('click')) return ['rgba(159,231,189,.08)', '#a7e8c2', 'rgba(159,231,189,.15)'];
    if (name.includes('sign')) return ['rgba(192,179,242,.08)', '#c6b9f1', 'rgba(192,179,242,.15)'];
    if (name.includes('purchase') || name.includes('checkout')) return ['rgba(241,201,130,.08)', '#edca8b', 'rgba(241,201,130,.15)'];
    return ['rgba(148,163,184,.055)', '#aeb8c3', 'rgba(148,163,184,.11)'];
};

export default function EventTable({ events = [] }) {
    const maxCount = Math.max(1, ...events.map(event => Number(event.count) || 0));
    const columns = [
        { icon: Tag, label: 'Event identity' },
        { icon: Hash, label: 'Volume' },
        { icon: Clock3, label: 'Last received' }
    ];

    return (
        <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[570px] border-collapse text-left">
                <thead>
                    <tr className="border-b border-white/[.055] bg-white/[.018]">
                        {columns.map(({ icon: Icon, label }) => <th key={label} className="px-5 py-3">
                            <div className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[.15em] text-slate-500"><Icon size={11} />{label}</div>
                        </th>)}
                    </tr>
                </thead>
                <tbody>
                    {events.length ? events.map(event => {
                        const [background, color, border] = eventColor(event.event_name);
                        const count = Number(event.count) || 0;
                        return <tr key={event.event_name} className="group border-b border-white/[.045] transition-colors hover:bg-white/[.018]">
                            <td className="px-5 py-3.5">
                                <span className="rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium tracking-tight" style={{ background, color, borderColor: border }}>{event.event_name}</span>
                            </td>
                            <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                    <span className="min-w-10 text-sm font-semibold tabular-nums text-slate-100">{count.toLocaleString()}</span>
                                    <div className="h-[3px] w-16 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-gradient-to-r from-[#6dbd91] to-[#a7e8c2]" style={{ width: `${count / maxCount * 100}%` }} /></div>
                                </div>
                            </td>
                            <td className="px-5 py-3.5 font-mono text-[11px] text-slate-500">
                                {event.last_seen && !Number.isNaN(new Date(event.last_seen).getTime()) ? new Date(event.last_seen).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
                            </td>
                        </tr>;
                    }) : <tr><td colSpan={3} className="px-6 py-16 text-center">
                        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-[14px] border border-white/[.07] bg-white/[.025]"><Activity size={18} className="text-slate-500" /></div>
                        <p className="text-[13px] font-semibold text-slate-300">No events recorded yet</p>
                        <p className="mt-1.5 text-[11px] text-slate-500">Events will appear here after the SDK sends its first batch.</p>
                    </td></tr>}
                </tbody>
            </table>
        </div>
    );
}
