import React from 'react';

const ScreenRoot = ({ children }) => (
    <div className="relative min-h-screen overflow-hidden bg-[#090d12]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-72 left-[42%] h-[620px] w-[620px] rounded-full opacity-30 blur-[130px]" style={{ background: 'radial-gradient(circle,rgba(85,154,115,.18),transparent 68%)' }} />
            <div className="absolute inset-0 opacity-[.035]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.25) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.25) 1px,transparent 1px)', backgroundSize: '64px 64px', maskImage: 'linear-gradient(to bottom,black,transparent 82%)' }} />
        </div>
        <div className="relative z-10 min-h-screen">{children}</div>
    </div>
);

export default ScreenRoot;
