import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import ScreenRoot from './components/ScreenRoot';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';
import { analytics } from './sdk/analytics';
import axios from 'axios';
import { refreshAuthToken, setAuthToken } from './utils/auth';

axios.interceptors.response.use(response => response, async error => {
    const request = error.config;
    if (error.response?.status !== 401 || !request || request._authRetried || request.url?.includes('/auth/')) {
        return Promise.reject(error);
    }
    request._authRetried = true;
    const token = await refreshAuthToken();
    if (!token) {
        setAuthToken(null);
        return Promise.reject(error);
    }
    request.headers = { ...request.headers, Authorization: `Bearer ${token}` };
    return axios(request);
});


ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <ErrorBoundary>
            <BrowserRouter>
                <App />
            </BrowserRouter>
        </ErrorBoundary>
    </React.StrictMode>
);

