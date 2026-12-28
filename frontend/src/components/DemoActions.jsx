import React, { useState } from 'react';
import { analytics } from '../sdk/analytics';
import { getAuthToken } from '../utils/auth';
import { ShoppingCart, CheckCircle, Eye, UserPlus, RotateCcw, Zap } from 'lucide-react';

const actions = [
    { name: 'page_view',          label: 'View Page',      icon: Eye,         color: '#a78bfa', glow: 'rgba(167,139,250,0.3)' },
    { name: 'add_to_cart',        label: 'Add to Cart',    icon: ShoppingCart,color: '#22d3ee', glow: 'rgba(34,211,238,0.3)' },
    { name: 'purchase_completed', label: 'Purchase',       icon: CheckCircle, color: '#4ade80', glow: 'rgba(74,222,128,0.3)' },
    { name: 'identify',           label: 'Simulate Login', icon: UserPlus,    color: '#60a5fa', glow: 'rgba(96,165,250,0.3)' },
    { name: 'reset',              label: 'Reset ID',       icon: RotateCcw,   color: '#f87171', glow: 'rgba(248,113,113,0.25)', danger: true },
];

const DemoActions = ({ onTrack }) => {
    const [active, setActive] = useState(null);

    const triggerEvent = async (name, props = {}) => {
        analytics.track(name, props);
        await analytics.flush();
        if (onTrack) onTrack();
    };

    const handleClick = async (action) => {
        setActive(action.name);
        setTimeout(() => setActive(null), 800);

        if (action.name === 'identify') {
            await analytics.identify(crypto.randomUUID(), getAuthToken());
            if (onTrack) onTrack();
        } else if (action.name === 'reset') {
            analytics.reset();
            window.location.reload();
        } else {
            await triggerEvent(action.name, { source: 'simulator' });
        }
    };

    return (
        <div className="grid grid-cols-2 gap-2.5">
            {actions.map((action) => {
                const Icon = action.icon;
                const isActive = active === action.name;
                return (
                    <button
                        key={action.name}
                        onClick={() => handleClick(action)}
                        className="flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-200 group relative overflow-hidden active:scale-95"
                        style={{
                            background: isActive ? `rgba(${action.glow.match(/[\d.]+/g).slice(0,3).join(',')},0.12)` : 'rgba(255,255,255,0.03)',
                            borderColor: isActive ? action.color + '40' : 'rgba(255,255,255,0.07)',
                            boxShadow: isActive ? `0 0 16px ${action.glow}` : 'none',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.borderColor = action.color + '30'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = isActive ? `rgba(${action.glow.match(/[\d.]+/g).slice(0,3).join(',')},0.12)` : 'rgba(255,255,255,0.03)'; e.currentTarget.style.borderColor = isActive ? action.color + '40' : 'rgba(255,255,255,0.07)'; }}
                    >
                        <div
                            className="w-8 h-8 rounded-xl flex items-center justify-center mb-2 transition-all duration-200 group-hover:scale-110"
                            style={{ background: `${action.color}18`, border: `1px solid ${action.color}25` }}
                        >
                            <Icon size={14} style={{ color: action.color }} />
                        </div>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-center leading-tight"
                            style={{ color: isActive ? action.color : '#64748b' }}>
                            {action.label}
                        </span>
                        {/* Active pulse ring */}
                        {isActive && (
                            <div className="absolute inset-0 rounded-xl animate-ping opacity-20"
                                style={{ border: `1px solid ${action.color}` }} />
                        )}
                    </button>
                );
            })}
        </div>
    );
};

export default DemoActions;
