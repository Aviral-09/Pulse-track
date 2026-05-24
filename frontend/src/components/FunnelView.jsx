import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { BarChart3 } from 'lucide-react';

// Landing page accent colors for each funnel step
const STEP_COLORS = [
    { bar: '#3b82f6', glow: 'rgba(59,130,246,0.3)',  badge: 'rgba(59,130,246,0.12)',  border: 'rgba(59,130,246,0.2)'  },
    { bar: '#06b6d4', glow: 'rgba(6,182,212,0.3)',   badge: 'rgba(6,182,212,0.12)',   border: 'rgba(6,182,212,0.2)'   },
    { bar: '#8b5cf6', glow: 'rgba(139,92,246,0.3)',  badge: 'rgba(139,92,246,0.12)',  border: 'rgba(139,92,246,0.2)'  },
    { bar: '#f59e0b', glow: 'rgba(245,158,11,0.3)',  badge: 'rgba(245,158,11,0.12)',  border: 'rgba(245,158,11,0.2)'  },
];

const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
        <div style={{
            background: 'rgba(10,14,23,0.95)',
            border: '1px solid rgba(59,130,246,0.2)',
            borderRadius: 12,
            padding: '10px 14px',
            boxShadow: '0 16px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(59,130,246,0.05)',
            backdropFilter: 'blur(20px)',
        }}>
            <p style={{ fontSize: 9, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
                {d.name}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 24 }}>
                    <span style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Users</span>
                    <span style={{ fontSize: 13, fontWeight: 800, color: '#fff', fontFamily: 'monospace' }}>{d.users}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 24 }}>
                    <span style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Conversion</span>
                    <span style={{ fontSize: 13, fontWeight: 800, color: '#60a5fa', fontFamily: 'monospace' }}>{d.conversion}%</span>
                </div>
            </div>
        </div>
    );
};

const FunnelView = ({ data }) => {
    const chartData = data.map(item => ({
        name: item.step.replace(/_/g, ' ').toUpperCase(),
        users: item.users,
        conversion: item.conversion_rate
    }));

    const hasData = data && data.length > 0 && data[0].users > 0;

    if (!hasData) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-center">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5 border"
                    style={{ background: 'rgba(59,130,246,0.06)', borderColor: 'rgba(59,130,246,0.12)' }}>
                    <BarChart3 size={24} className="text-slate-600" />
                </div>
                <p className="text-sm font-extrabold text-white mb-1" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
                    No funnel data yet
                </p>
                <p className="text-xs text-slate-600 max-w-[220px]">
                    Trigger step events using the simulator to populate the pipeline.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col">
            {/* Chart */}
            <div className="px-8 pt-6 pb-2">
                <div style={{ height: 260 }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 60, top: 4, bottom: 4 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.04)" />
                            <XAxis type="number" hide />
                            <YAxis
                                dataKey="name"
                                type="category"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#475569', fontSize: 9, fontWeight: 700, letterSpacing: '0.08em' }}
                                width={110}
                            />
                            <Tooltip
                                cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                                content={<CustomTooltip />}
                            />
                            <Bar dataKey="users" radius={[0, 6, 6, 0]} barSize={26}>
                                {chartData.map((_, i) => {
                                    const c = STEP_COLORS[i % STEP_COLORS.length];
                                    return <Cell key={i} fill={c.bar} fillOpacity={0.85} />;
                                })}
                                <LabelList
                                    dataKey="conversion"
                                    position="right"
                                    content={({ x, y, width, value }) => (
                                        <text x={x + width + 10} y={y + 17} fill="#60a5fa" fontSize={10} fontWeight={700}>
                                            {value}%
                                        </text>
                                    )}
                                />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Step cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 px-8 pb-8 mt-4">
                {data.map((step, i) => {
                    const c = STEP_COLORS[i % STEP_COLORS.length];
                    return (
                        <div
                            key={i}
                            className="rounded-xl p-4 text-center transition-all duration-200 border"
                            style={{ background: c.badge, borderColor: c.border }}
                        >
                            <p className="text-[9px] font-bold uppercase tracking-widest mb-2"
                                style={{ color: c.bar }}>
                                {step.step.replace(/_/g, ' ')}
                            </p>
                            <p className="text-2xl font-extrabold text-white tracking-tight mb-1"
                                style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
                                {step.users.toLocaleString()}
                            </p>
                            {i > 0 && (
                                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold mt-1"
                                    style={{ background: 'rgba(59,130,246,0.1)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.15)' }}>
                                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#3b82f6', boxShadow: '0 0 4px #3b82f680' }} />
                                    {step.conversion_rate}% conv.
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default FunnelView;
