import React from 'react';

const AppShell = ({ children }) => {
    return (
        <div className="shared_page-layout bg-transparent text-[var(--text-primary)] transition-colors duration-500 dashboard-shell">
            {children}
        </div>
    );
};

export default AppShell;
