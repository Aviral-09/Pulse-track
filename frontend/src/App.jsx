import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { getAuthToken } from './utils/auth';

const LandingPage = lazy(() => import('./components/LandingPage'));
const Dashboard = lazy(() => import('./Dashboard'));
const Onboarding = lazy(() => import('./Onboarding'));
const ScreenRoot = lazy(() => import('./components/ScreenRoot'));
const SignIn = lazy(() => import('./SignIn'));

const Authenticated = ({ children }) => getAuthToken()
    ? children
    : <Navigate to="/login" replace />;

export default function App() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-[#070b12]" aria-label="Loading page" />}>
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<SignIn />} />
                <Route path="/onboarding" element={<Authenticated><ScreenRoot><Onboarding /></ScreenRoot></Authenticated>} />
                <Route path="/dashboard" element={<Authenticated><ScreenRoot><Dashboard /></ScreenRoot></Authenticated>} />
                <Route path="*" element={<LandingPage />} />
            </Routes>
        </Suspense>
    );
}

