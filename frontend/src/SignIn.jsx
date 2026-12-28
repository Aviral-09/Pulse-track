import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import { setAuthToken } from './utils/auth';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '');
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export default function SignIn() {
    const navigate = useNavigate();
    const [mode, setMode] = useState('signin');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const submit = async (event) => {
        event.preventDefault();
        setError('');
        if (!supabaseUrl || !supabaseAnonKey) {
            setError('Authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
            return;
        }
        setBusy(true);
        try {
            const isSignup = mode === 'signup';
            const endpoint = isSignup
                ? `${supabaseUrl}/auth/v1/signup`
                : `${supabaseUrl}/auth/v1/token?grant_type=password`;
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', apikey: supabaseAnonKey },
                body: JSON.stringify({ email: email.trim(), password })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.msg || data.message || data.error_description || data.error || 'Authentication failed.');
            if (!data.access_token) {
                setError('Check your email to confirm your account, then sign in.');
                setMode('signin');
                return;
            }
            setAuthToken(data.access_token);
            if (data.refresh_token) localStorage.setItem('pulse_refresh_token', data.refresh_token);
            navigate('/dashboard', { replace: true });
        } catch (requestError) {
            setError(requestError.message || 'Unable to reach the authentication service.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <main className="min-h-screen bg-[#070b12] text-white flex items-center justify-center px-5 py-12">
            <div className="w-full max-w-5xl grid lg:grid-cols-[1.1fr_0.9fr] overflow-hidden rounded-[28px] border border-white/10 bg-[#0b111b] shadow-[0_32px_120px_rgba(0,0,0,.5)]">
                <section className="relative hidden lg:flex flex-col justify-between p-12 min-h-[620px] overflow-hidden border-r border-white/10">
                    <div className="absolute inset-0 opacity-70" style={{ background: 'radial-gradient(circle at 22% 18%,rgba(14,165,233,.22),transparent 38%),radial-gradient(circle at 88% 80%,rgba(34,197,94,.12),transparent 34%)' }} />
                    <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.35) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.35) 1px,transparent 1px)', backgroundSize: '44px 44px' }} />
                    <div className="relative flex items-center gap-3 text-sm font-bold tracking-[.18em] uppercase"><Activity className="text-cyan-300" size={20} /> PulseTrack</div>
                    <div className="relative max-w-md">
                        <div className="mb-5 text-[11px] font-bold tracking-[.28em] uppercase text-cyan-300">Signal, made visible</div>
                        <h1 className="text-5xl leading-[1.04] font-semibold tracking-[-.045em]">Understand what your product users do.</h1>
                        <p className="mt-6 text-base leading-7 text-slate-400">Securely connect your workspace to event streams, funnels and retention insights.</p>
                    </div>
                    <div className="relative flex items-center gap-3 text-xs text-slate-500"><span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_14px_#34d399]" /> Workspace authentication is protected by Supabase</div>
                </section>
                <section className="p-7 sm:p-12 lg:p-14 flex flex-col justify-center">
                    <Link to="/" className="lg:hidden flex items-center gap-2 text-xs font-bold tracking-[.16em] uppercase text-slate-300 mb-10"><Activity className="text-cyan-300" size={18} /> PulseTrack</Link>
                    <div className="text-[11px] font-bold tracking-[.24em] uppercase text-cyan-300">Workspace access</div>
                    <h2 className="mt-3 text-3xl font-semibold tracking-tight">{mode === 'signin' ? 'Welcome back' : 'Create your account'}</h2>
                    <p className="mt-2 text-sm text-slate-400">{mode === 'signin' ? 'Sign in to continue to your analytics workspace.' : 'Set up access to start tracking your product.'}</p>
                    <form className="mt-9 space-y-5" onSubmit={submit}>
                        <label className="block text-xs font-semibold text-slate-300">Email address
                            <span className="mt-2 flex items-center gap-3 rounded-xl border border-white/10 bg-[#070b12] px-4 focus-within:border-cyan-400/60">
                                <Mail size={16} className="text-slate-500" /><input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-600" placeholder="you@company.com" />
                            </span>
                        </label>
                        <label className="block text-xs font-semibold text-slate-300">Password
                            <span className="mt-2 flex items-center gap-3 rounded-xl border border-white/10 bg-[#070b12] px-4 focus-within:border-cyan-400/60">
                                <LockKeyhole size={16} className="text-slate-500" /><input required type="password" minLength={8} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-600" placeholder="At least 8 characters" />
                            </span>
                        </label>
                        {error && <p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/5 px-3 py-2.5 text-sm text-rose-300">{error}</p>}
                        <button disabled={busy} className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-3.5 text-sm font-bold text-[#06121a] transition hover:bg-cyan-200 disabled:cursor-wait disabled:opacity-60">{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'} {!busy && <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />}</button>
                    </form>
                    <p className="mt-6 text-center text-sm text-slate-500">{mode === 'signin' ? 'New to PulseTrack?' : 'Already have an account?'} <button onClick={() => { setError(''); setMode(mode === 'signin' ? 'signup' : 'signin'); }} className="font-semibold text-cyan-300 hover:text-cyan-200">{mode === 'signin' ? 'Create an account' : 'Sign in'}</button></p>
                    <p className="mt-8 text-center text-[11px] leading-5 text-slate-600">By continuing, your session token is stored in this browser and sent only to the configured PulseTrack API.</p>
                </section>
            </div>
        </main>
    );
}
