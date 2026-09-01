import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import { getAuthHeader } from '../utils/auth';

const API_BASE = '/api/v1/analytics';

export const useAnalytics = (projectId, timeRange = '24h', pollingInterval = 30000, enabledModules = [], cohortId = null) => {
    const [overview, setOverview] = useState({ total_events: 0, unique_users: 0, active_users_24h: 0 });
    const [events, setEvents] = useState([]);
    const [funnel, setFunnel] = useState([]);
    const [retention, setRetention] = useState([]);
    const [segmentation, setSegmentation] = useState({ data: [], meta: {} });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const activeProjectIdRef = useRef(projectId);
    const abortControllerRef = useRef(null);

    useEffect(() => {
        activeProjectIdRef.current = projectId;
    }, [projectId]);

    const fetchData = useCallback(async (signal = null) => {
        if (!projectId) return;

        setLoading(true);
        setError(null);

        try {
            const headers = getAuthHeader();
            const defaultSteps = 'page_view,signup_completed,feature_used';
            const axiosConfig = { 
                params: { project_id: projectId }, 
                headers,
                ...(signal ? { signal } : {})
            };

            const [overviewRes, eventsRes, funnelRes, retentionRes] = await Promise.all([
                axios.get(`${API_BASE}/overview`, axiosConfig),
                axios.get(`${API_BASE}/events`, axiosConfig),
                axios.get(`${API_BASE}/funnel`, { ...axiosConfig, params: { project_id: projectId, steps: defaultSteps } }),
                axios.get(`${API_BASE}/retention`, axiosConfig)
            ]);

            // Discard stale responses if project ID changed while request was in-flight
            if (activeProjectIdRef.current !== projectId) return;

            setOverview(overviewRes.data || { total_events: 0, unique_users: 0, active_users_24h: 0 });
            setEvents(Array.isArray(eventsRes.data) ? eventsRes.data : []);

            const rawSteps = funnelRes.data?.steps || (Array.isArray(funnelRes.data) ? funnelRes.data : []);
            const firstStepCount = rawSteps.length > 0 ? (rawSteps[0].count ?? rawSteps[0].users ?? 0) : 0;

            const normalizedFunnel = rawSteps.map(item => {
                const stepCount = item.count ?? item.users ?? 0;
                const conversionRate = firstStepCount > 0 ? parseFloat(((stepCount / firstStepCount) * 100).toFixed(1)) : 0;
                return {
                    step: item.event_name || item.step || 'unknown',
                    users: stepCount,
                    conversion_rate: conversionRate
                };
            });

            setFunnel(normalizedFunnel);
            setRetention(retentionRes.data?.retention || (Array.isArray(retentionRes.data) ? retentionRes.data : []));
        } catch (err) {
            // Ignore intentional cancellations
            if (axios.isCancel(err) || err.name === 'CanceledError' || err.name === 'AbortError') {
                return;
            }
            if (activeProjectIdRef.current !== projectId) return;

            console.error('API analytics fetch error:', err);
            setError(err.response?.data?.error || err.message || 'Failed to fetch analytics');
            setOverview({ total_events: 0, unique_users: 0, active_users_24h: 0 });
            setEvents([]);
            setFunnel([]);
            setRetention([]);
        } finally {
            if (activeProjectIdRef.current === projectId) {
                setLoading(false);
            }
        }
    }, [projectId, timeRange, enabledModules, cohortId]);

    const fetchSegmentation = useCallback(async (eventName, filterProp, filterValue, signal = null) => {
        if (!projectId) return;
        setLoading(true);
        try {
            const res = await axios.get(`${API_BASE}/segmentation`, {
                params: {
                    project_id: projectId,
                    range: timeRange,
                    event: eventName,
                    prop: filterProp,
                    val: filterValue,
                    cohort_id: cohortId
                },
                headers: getAuthHeader(),
                ...(signal ? { signal } : {})
            });

            if (activeProjectIdRef.current !== projectId) return;
            setSegmentation(res.data || { series: [], data: [] });
        } catch (err) {
            if (axios.isCancel(err) || err.name === 'CanceledError' || err.name === 'AbortError') {
                return;
            }
            if (activeProjectIdRef.current !== projectId) return;

            console.error('Segmentation failed:', err);
            setSegmentation({ series: [], data: [], meta: { error: err.response?.data?.error || 'Segmentation API unavailable' } });
        } finally {
            if (activeProjectIdRef.current === projectId) {
                setLoading(false);
            }
        }
    }, [projectId, timeRange, cohortId]);

    useEffect(() => {
        const controller = new AbortController();
        abortControllerRef.current = controller;

        fetchData(controller.signal);

        const interval = setInterval(() => {
            fetchData(controller.signal);
        }, pollingInterval);

        return () => {
            controller.abort();
            clearInterval(interval);
        };
    }, [fetchData, pollingInterval]);

    const conversionRate = useMemo(() => {
        if (!funnel || !funnel.length) return 0;
        const topStep = funnel[0].users;
        const bottomStep = funnel[funnel.length - 1].users;
        if (!topStep) return 0;
        return ((bottomStep / topStep) * 100).toFixed(1);
    }, [funnel]);

    return {
        overview,
        events,
        funnel,
        retention,
        segmentation,
        loading,
        error,
        conversionRate,
        refetch: () => fetchData(),
        fetchSegmentation
    };
};
