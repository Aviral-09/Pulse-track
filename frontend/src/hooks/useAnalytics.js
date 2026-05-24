import { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';

const API_BASE = '/api/v1/analytics';

export const useAnalytics = (projectId, timeRange = '24h', pollingInterval = 30000, enabledModules = [], cohortId = null) => {
    const [overview, setOverview] = useState({});
    const [events, setEvents] = useState([]);
    const [funnel, setFunnel] = useState([]);
    const [retention, setRetention] = useState([]);
    const [segmentation, setSegmentation] = useState({ data: [], meta: {} });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchData = useCallback(async () => {
        if (!projectId) return;

        setLoading(true);
        setError(null);
        try {
            console.log('Using mock analytics data');
            setOverview({ total_events: 125430, unique_users: 12450, active_users_24h: 3450 });
            setEvents([
                { event_name: 'page_view', count: 12450, last_seen: new Date().toISOString() },
                { event_name: 'signup_completed', count: 3450, last_seen: new Date().toISOString() },
                { event_name: 'feature_used', count: 1200, last_seen: new Date().toISOString() }
            ]);
            setFunnel([
                { step: 'page_view', users: 10000, conversion_rate: 100 },
                { step: 'signup_completed', users: 5000, conversion_rate: 50 },
                { step: 'feature_used', users: 1200, conversion_rate: 12 }
            ]);
            setRetention([
                { day: 0, percentage: 100 },
                { day: 1, percentage: 80 },
                { day: 7, percentage: 40 },
                { day: 30, percentage: 20 }
            ]);
        } catch (err) {
            console.error('Error setting mock data:', err);
        } finally {
            setLoading(false);
        }
    }, [projectId, timeRange, enabledModules, cohortId]);

    const fetchSegmentation = useCallback(async (eventName, filterProp, filterValue) => {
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
                }
            });
            setSegmentation(res.data);
        } catch (err) {
            console.error('Segmentation failed:', err);
        } finally {
            setLoading(false);
        }
    }, [projectId, timeRange, cohortId]);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, pollingInterval);
        return () => clearInterval(interval);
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
        refetch: fetchData,
        fetchSegmentation
    };
};

