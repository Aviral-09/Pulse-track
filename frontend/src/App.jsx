import React from 'react';
import { Routes, Route } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import Dashboard from './Dashboard';
import Onboarding from './Onboarding';
import ScreenRoot from './components/ScreenRoot';

export default function App() {
    return (
        <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/onboarding" element={<ScreenRoot><Onboarding /></ScreenRoot>} />
            <Route path="/dashboard" element={<ScreenRoot><Dashboard /></ScreenRoot>} />
            {/* Catch-all route to redirect to landing */}
            <Route path="*" element={<LandingPage />} />
        </Routes>
    );
}

