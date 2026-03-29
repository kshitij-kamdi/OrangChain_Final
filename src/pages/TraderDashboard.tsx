import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { ChevronDown, Calendar, AlertCircle, RefreshCw, TrendingUp, BarChart2, ShoppingCart, Package } from 'lucide-react';
import { ComposedChart, Area, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const ALL_MARKETS = [
  'Nagpur APMC','Hingna APMC','Kamthi APMC','Narkhed APMC','Varud APMC',
  'Varud(Rajura Bazar) APMC','Chandrapur(Ganjwad) APMC',
  'Amrawati(Frui & Veg. Market) APMC','Jalgaon APMC',
  'Chattrapati Sambhajinagar APMC','Ahmednagar APMC','Rahuri APMC',
  'Rahata APMC','Shrirampur APMC','Nasik APMC','Pune APMC',
  'Pune(Moshi) APMC','Sangli(Phale, Bhajipura Market) APMC',
  'Kalyan APMC','Mumbai- Fruit Market APMC'
];

const ML_URL      = 'http://localhost:8000';
const BACKEND_URL = 'http://localhost:5000';
const todayISO    = () => new Date().toISOString().split('T')[0];

const recColor = (r: string) => {
  const u = (r||'').toUpperCase();
  if (u.includes('SELL NOW'))  return '#16a34a';
  if (u.includes('REROUTE'))   return '#ef4444';
  if (u.includes('HOLD'))      return '#f59e0b';
  if (u.includes('SELL'))      return '#f97316';
  return '#4a5568';
};
const recBg = (r: string) => {
  const u = (r||'').toUpperCase();
  if (u.includes('SELL NOW'))  return '#f0fdf4';
  if (u.includes('REROUTE'))   return '#fef2f2';
  if (u.includes('HOLD'))      return '#fffbeb';
  if (u.includes('SELL'))      return '#fff7ed';
  return '#f8fafc';
};

const PERIOD_MAP: Record<string, number> = { '7 Days': 7, '1 Month': 30, '3 Months': 90, '6 Months': 180 };

const TraderDashboard = () => {
  const { token } = useAuth();
  const [activeTab,    setActiveTab]    = useState('analysis');
  const [market,       setMarket]       = useState('Nagpur APMC');
  const [predDate,     setPredDate]     = useState(todayISO());
  const [mlData,       setMlData]       = useState<any>(null);
  const [loading,      setLoading]      = useState(false);
  const [predError,    setPredError]    = useState('');
  const [forecastData, setForecastData] = useState<any[]>([]);

  // Historical / Intel tab
  const [histMarket,   setHistMarket]   = useState('Nagpur APMC');
  const [period,       setPeriod]       = useState('1 Month');
  const [chartData,    setChartData]    = useState<any[]>([]);
  const [histStats,    setHistStats]    = useState<any>(null);
  const [histLoading,  setHistLoading]  = useState(false);
  const [histError,    setHistError]    = useState('');

  // Compare markets tab
  const [compareData,  setCompareData]  = useState<any[]>([]);
  const [cmpLoading,   setCmpLoading]   = useState(false);
  const [cmpError,     setCmpError]     = useState('');

  // Available produce (for trade opportunities)
  const [produce,      setProduce]      = useState<any[]>([]);
  const [produceLoad,  setProduceLoad]  = useState(false);

  useEffect(() => { fetchPrediction(); }, [market, predDate]);
  useEffect(() => { if (activeTab === 'historical') fetchHistorical(); }, [activeTab, histMarket, period]);
  useEffect(() => { if (activeTab === 'compare')    fetchCompare();    }, [activeTab]);
  useEffect(() => { if (activeTab === 'opportunities') fetchProduce(); }, [activeTab]);

  const fetchPrediction = async () => {
    setLoading(true); setPredError(''); setMlData(null);
    try {
      const r1 = await fetch(`${ML_URL}/predict?market=${encodeURIComponent(market)}&date=${predDate}`);
      if (!r1.ok) throw new Error(`HTTP ${r1.status} — ${await r1.text()}`);
      setMlData(await r1.json());
      const r2 = await fetch(`${ML_URL}/forecast?market=${encodeURIComponent(market)}&days=7`);
      if (r2.ok) setForecastData((await r2.json()).forecast ?? []);
    } catch (e: any) { setPredError(e.message || 'ML server error. Is it running on port 8000?'); }
    finally { setLoading(false); }
  };

  const fetchHistorical = async () => {
    setHistLoading(true); setHistError('');
    try {
      const days = PERIOD_MAP[period] || 30;
      const res = await fetch(`${ML_URL}/historical?market=${encodeURIComponent(histMarket)}&days=${days}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const hist: any[] = json.historical || [];
      const step = Math.max(1, Math.ceil(hist.length / 60));
      setChartData(hist.filter((_: any, i: number) => i % step === 0).map((d: any) => ({
        date: d.date.slice(5), modal: d.modal_price, min: d.min_price, max: d.max_price,
        volume: Math.round(d.volume || 0)
      })));
      if (hist.length > 0) {
        const modals = hist.map((d: any) => d.modal_price);
        setHistStats({ avg: Math.round(modals.reduce((a: number, b: number) => a + b, 0) / modals.length), high: Math.round(Math.max(...modals)), low: Math.round(Math.min(...modals)) });
      }
    } catch (e: any) { setHistError(e.message || 'ML server unavailable'); }
    finally { setHistLoading(false); }
  };

  const fetchCompare = async () => {
    setCmpLoading(true); setCmpError('');
    try {
      const res = await fetch(`${ML_URL}/compare-markets`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setCompareData(json.markets || []);
    } catch (e: any) { setCmpError(e.message || 'ML server unavailable'); }
    finally { setCmpLoading(false); }
  };

  const fetchProduce = async () => {
    setProduceLoad(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/buyer/produce`);
      if (res.ok) setProduce(await res.json());
    } catch {} finally { setProduceLoad(false); }
  };

  const forecastChart = forecastData.map((d: any) => ({
    name: d.date.slice(5), modal: d.modal_price, min: d.min_price, max: d.max_price
  }));

  const tabBtn = (id: string, label: string, icon: React.ReactNode) => (
    <button key={id} onClick={() => setActiveTab(id)} style={{
      padding: '0.6rem 1.25rem', background: activeTab === id ? '#f97316' : 'white',
      color: activeTab === id ? 'white' : '#4a5568', border: 'none', borderRadius: '8px',
      fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
      boxShadow: activeTab === id ? '0 4px 10px rgba(249,115,22,0.3)' : '0 2px 4px rgba(0,0,0,0.02)',
      transition: 'all 0.15s'
    }}>
      {icon} {label}
    </button>
  );

  return (
    <div style={{ padding: '2rem 2.5rem', background: '#f5f7fa', minHeight: '100vh' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#1a202c', margin: 0, letterSpacing: '-0.5px' }}>Market Intelligence Hub</h1>
        <p style={{ color: '#4a5568', fontSize: '0.95rem', marginTop: '0.2rem' }}>Real-time commodity trends, regional analysis, and trade opportunities.</p>
      </header>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        {tabBtn('analysis',      'Price Analysis',    <TrendingUp size={15} />)}
        {tabBtn('historical',    'Historical Data',   <BarChart2 size={15} />)}
        {tabBtn('compare',       'Compare Markets',   '⚖️')}
        {tabBtn('opportunities', 'Trade Listings',    <ShoppingCart size={15} />)}
      </div>

      {/* ── PRICE ANALYSIS ─────────────────────────────────────────────── */}
      {activeTab === 'analysis' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 340px', gap: '2rem' }}>
          <div style={{ background: 'white', borderRadius: '16px', padding: '2rem', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1a202c', margin: '0 0 0.25rem 0' }}>7-Day Price Forecast</h3>
                <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: 0 }}>Min / Modal / Max prices per quintal (₹)</p>
              </div>
              <button onClick={fetchPrediction} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.5rem 0.9rem', fontSize: '0.8rem', fontWeight: 700, color: '#4a5568', cursor: 'pointer' }}>
                <RefreshCw size={13} style={loading ? { animation: 'spin 1s linear infinite' } : {}} /> Refresh
              </button>
            </div>
            {loading && <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem', color: '#94a3b8' }}><div style={{ width: 32, height: 32, border: '3px solid #f97316', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />Fetching prediction…</div>}
            {!loading && predError && <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}><p style={{ color: '#e53e3e', fontSize: '0.85rem', textAlign: 'center' }}>⚠ {predError}</p><button onClick={fetchPrediction} style={{ background: '#f97316', color: 'white', border: 'none', padding: '0.6rem 1.5rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 700 }}>Retry</button></div>}
            {!loading && !predError && forecastChart.length > 0 && (
              <ResponsiveContainer width="100%" height={300}>
                {/* @ts-ignore */}
                <ComposedChart data={forecastChart} margin={{ top: 6, right: 10, left: 0, bottom: 0 }}>
                  <defs><linearGradient id="td-modal" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f97316" stopOpacity={0.18}/><stop offset="95%" stopColor="#f97316" stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#a0aec0', fontWeight: 700 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#a0aec0', fontWeight: 700 }} tickFormatter={v => `₹${(v/1000).toFixed(1)}k`} width={55} />
                  <Tooltip content={({ active, payload, label }: any) => {
                    if (!active || !payload?.length) return null;
                    return <div style={{ background: '#1a202c', color: 'white', padding: '0.9rem 1.1rem', borderRadius: '10px', fontSize: '0.8rem' }}><p style={{ margin: '0 0 0.4rem 0', color: '#94a3b8', fontWeight: 700, fontSize: '0.7rem' }}>{label}</p>{payload.map((p: any) => <p key={p.name} style={{ margin: '0.1rem 0', color: p.color, fontWeight: 700 }}>{p.name}: ₹{Number(p.value).toLocaleString()}</p>)}</div>;
                  }} />
                  <Area type="monotone" dataKey="max"   name="Max"   stroke="#3b82f6" strokeWidth={1.5} strokeDasharray="5 5" fill="none" dot={false} />
                  <Area type="monotone" dataKey="modal" name="Modal" stroke="#f97316" strokeWidth={2.5} fill="url(#td-modal)" dot={{ r: 4, fill: '#f97316', stroke: 'white', strokeWidth: 2 }} />
                  <Line  type="monotone" dataKey="min"   name="Min"   stroke="#10b981" strokeWidth={1.5} strokeDasharray="5 5" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>

          <div style={{ background: 'white', borderRadius: '16px', padding: '2rem', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1a202c', margin: '0 0 1.5rem 0' }}>Market Analysis</h3>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#718096', textTransform: 'uppercase', marginBottom: '0.4rem' }}>Select Mandi</label>
              <div style={{ position: 'relative' }}>
                <select value={market} onChange={e => setMarket(e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', background: '#f7fafc', border: 'none', borderRadius: '8px', fontSize: '0.9rem', color: '#2d3748', appearance: 'none', outline: 'none' }}>
                  {ALL_MARKETS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <ChevronDown size={14} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#a0aec0', pointerEvents: 'none' }} />
              </div>
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#718096', textTransform: 'uppercase', marginBottom: '0.4rem' }}>Predict for Date</label>
              <div style={{ position: 'relative' }}>
                <input type="date" value={predDate} onChange={e => setPredDate(e.target.value)} style={{ width: '100%', padding: '0.75rem 1rem', background: '#f7fafc', border: 'none', borderRadius: '8px', fontSize: '0.9rem', color: '#2d3748', outline: 'none', boxSizing: 'border-box' }} />
                <Calendar size={14} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#a0aec0', pointerEvents: 'none' }} />
              </div>
            </div>
            {mlData && (
              <>
                <div style={{ background: recBg(mlData.recommendation), padding: '1rem', borderRadius: '10px', marginBottom: '1rem', border: `1px solid ${recColor(mlData.recommendation)}30` }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: recColor(mlData.recommendation), textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.4rem' }}>Recommendation</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 900, color: recColor(mlData.recommendation) }}>{mlData.recommendation}</div>
                </div>
                <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '1rem', borderLeft: '3px solid #f97316' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#a0aec0', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.75rem' }}>Predicted Prices (₹/quintal)</div>
                  {[
                    { label: 'Min',   value: mlData.predicted_prices?.min_price,   color: '#4a5568' },
                    { label: 'Modal', value: mlData.predicted_prices?.modal_price, color: '#f97316' },
                    { label: 'Max',   value: mlData.predicted_prices?.max_price,   color: '#4a5568' }
                  ].map(row => (
                    <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderBottom: '1px solid #f1f5f9' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#718096' }}>{row.label}</span>
                      <span style={{ fontSize: '1rem', fontWeight: 800, color: row.color }}>₹{Number(row.value).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                {mlData.demand_signal?.pressure && (
                  <div style={{ marginTop: '1rem', background: '#f0fdf4', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #86efac' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#166534', textTransform: 'uppercase' }}>Market Signal</div>
                    <div style={{ fontSize: '0.85rem', color: '#166534', fontWeight: 600 }}>{mlData.demand_signal.pressure} — {mlData.demand_signal.signal}</div>
                  </div>
                )}
                {mlData.net_price != null && (
                  <div style={{ marginTop: '1rem', background: '#fff7ed', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #fed7aa' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9a3412', textTransform: 'uppercase' }}>Net after Transport</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#c2410c' }}>₹{Number(mlData.net_price).toLocaleString()} / quintal</div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ── HISTORICAL DATA ─────────────────────────────────────────────── */}
      {activeTab === 'historical' && (
        <div style={{ background: 'white', borderRadius: '16px', padding: '2rem', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1a202c', margin: 0 }}>Historical Price Trends</h3>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <select value={histMarket} onChange={e => setHistMarket(e.target.value)} style={{ padding: '0.6rem 2rem 0.6rem 0.9rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.85rem', appearance: 'none', outline: 'none', cursor: 'pointer' }}>
                  {ALL_MARKETS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <ChevronDown size={13} style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
              </div>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                {Object.keys(PERIOD_MAP).map(p => (
                  <button key={p} onClick={() => setPeriod(p)} style={{ padding: '0.5rem 0.85rem', background: period === p ? '#f97316' : '#f8fafc', color: period === p ? 'white' : '#4a5568', border: `1px solid ${period === p ? '#f97316' : '#e2e8f0'}`, borderRadius: '8px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {histStats && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
              {[
                { label: 'Avg Modal', value: `₹${histStats.avg.toLocaleString()}`, color: '#f97316' },
                { label: 'Period High', value: `₹${histStats.high.toLocaleString()}`, color: '#16a34a' },
                { label: 'Period Low',  value: `₹${histStats.low.toLocaleString()}`,  color: '#ef4444' }
              ].map(s => (
                <div key={s.label} style={{ background: '#f8fafc', borderRadius: '10px', padding: '1rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '0.3rem' }}>{s.label}</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 900, color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>
          )}
          {histLoading && <div style={{ height: 350, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div style={{ width: 32, height: 32, border: '3px solid #f97316', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /></div>}
          {!histLoading && histError && <div style={{ padding: '2rem', textAlign: 'center', color: '#e53e3e' }}>⚠ {histError}<br /><small>Make sure the ML service is running on port 8000.</small></div>}
          {!histLoading && !histError && chartData.length > 0 && (
            <ResponsiveContainer width="100%" height={350}>
              {/* @ts-ignore */}
              <ComposedChart data={chartData} margin={{ top: 6, right: 10, left: 0, bottom: 0 }}>
                <defs><linearGradient id="hist-modal" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f97316" stopOpacity={0.15}/><stop offset="95%" stopColor="#f97316" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#a0aec0' }} interval="preserveStartEnd" />
                <YAxis yAxisId="price" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#a0aec0' }} tickFormatter={v => `₹${(v/1000).toFixed(1)}k`} width={55} />
                <YAxis yAxisId="vol" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#a0aec0' }} tickFormatter={v => `${(v/1000).toFixed(0)}T`} width={40} />
                <Tooltip content={({ active, payload, label }: any) => {
                  if (!active || !payload?.length) return null;
                  return <div style={{ background: '#1a202c', color: 'white', padding: '0.9rem 1.1rem', borderRadius: '10px', fontSize: '0.8rem' }}><p style={{ margin: '0 0 0.4rem 0', color: '#94a3b8', fontWeight: 700, fontSize: '0.7rem' }}>{label}</p>{payload.map((p: any) => <p key={p.name} style={{ margin: '0.1rem 0', color: p.color, fontWeight: 700 }}>{p.name}: {p.name === 'Volume' ? `${Number(p.value).toLocaleString()} T` : `₹${Number(p.value).toLocaleString()}`}</p>)}</div>;
                }} />
                <Legend wrapperStyle={{ fontSize: '0.8rem', fontWeight: 700 }} />
                <Bar yAxisId="vol" dataKey="volume" name="Volume" fill="#e2e8f0" opacity={0.6} />
                <Area yAxisId="price" type="monotone" dataKey="max"   name="Max"   stroke="#3b82f6" strokeWidth={1} strokeDasharray="4 4" fill="none" dot={false} />
                <Area yAxisId="price" type="monotone" dataKey="modal" name="Modal" stroke="#f97316" strokeWidth={2} fill="url(#hist-modal)" dot={false} />
                <Line  yAxisId="price" type="monotone" dataKey="min"   name="Min"   stroke="#10b981" strokeWidth={1} strokeDasharray="4 4" dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      {/* ── COMPARE MARKETS ─────────────────────────────────────────────── */}
      {activeTab === 'compare' && (
        <div style={{ background: 'white', borderRadius: '16px', padding: '2rem', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1a202c', margin: '0 0 0.25rem 0' }}>Market Comparison</h3>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', margin: 0 }}>All markets ranked by net profit after transport cost</p>
            </div>
            <button onClick={fetchCompare} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.5rem 0.9rem', fontSize: '0.8rem', fontWeight: 700, color: '#4a5568', cursor: 'pointer' }}>
              <RefreshCw size={13} style={cmpLoading ? { animation: 'spin 1s linear infinite' } : {}} /> Refresh
            </button>
          </div>
          {cmpLoading && <div style={{ padding: '3rem', textAlign: 'center' }}><div style={{ width: 32, height: 32, border: '3px solid #f97316', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto' }} /></div>}
          {!cmpLoading && cmpError && <div style={{ padding: '2rem', textAlign: 'center', color: '#e53e3e' }}>⚠ {cmpError}<br /><small>ML service must be running on port 8000.</small></div>}
          {!cmpLoading && !cmpError && compareData.length > 0 && (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {compareData.slice(0, 15).map((m: any, i: number) => (
                <div key={m.market} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', background: i === 0 ? '#fff7ed' : '#f8fafc', borderRadius: '10px', border: i === 0 ? '1px solid #fed7aa' : '1px solid transparent' }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: i === 0 ? '#f97316' : i < 3 ? '#f3f4f6' : '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 900, color: i === 0 ? 'white' : '#94a3b8', flexShrink: 0 }}>
                    {i + 1}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1a202c' }}>{m.market}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Transport: ₹{Number(m.transport_cost || 0).toFixed(0)} / quintal · {m.distance_km || 0} km</div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '1rem', fontWeight: 900, color: i === 0 ? '#f97316' : '#1a202c' }}>₹{Number(m.net_price || m.modal_price || 0).toLocaleString()}</div>
                    <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>net / quintal</div>
                  </div>
                  <div style={{ flexShrink: 0 }}>
                    <span style={{ background: (m.recommendation || '').includes('SELL') ? '#f0fdf4' : (m.recommendation || '').includes('HOLD') ? '#fffbeb' : '#f8fafc', color: (m.recommendation || '').includes('SELL') ? '#16a34a' : (m.recommendation || '').includes('HOLD') ? '#b45309' : '#64748b', padding: '0.3rem 0.75rem', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700 }}>
                      {m.recommendation || '—'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TRADE LISTINGS ─────────────────────────────────────────────── */}
      {activeTab === 'opportunities' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1a202c', margin: '0 0 0.25rem 0' }}>Available Produce Listings</h3>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', margin: 0 }}>Live marketplace inventory — track and analyse trade opportunities</p>
            </div>
            <button onClick={fetchProduce} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.5rem 0.9rem', fontSize: '0.8rem', fontWeight: 700, color: '#4a5568', cursor: 'pointer' }}>
              <RefreshCw size={13} style={produceLoad ? { animation: 'spin 1s linear infinite' } : {}} /> Refresh
            </button>
          </div>
          {produceLoad && <div style={{ padding: '3rem', textAlign: 'center' }}><div style={{ width: 32, height: 32, border: '3px solid #f97316', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto' }} /></div>}
          {!produceLoad && produce.length === 0 && (
            <div style={{ background: 'white', borderRadius: '16px', padding: '3rem', textAlign: 'center' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
              <h3 style={{ fontWeight: 800, color: '#1a202c' }}>No listings available</h3>
              <p style={{ color: '#94a3b8' }}>Check back once farmers publish their produce.</p>
            </div>
          )}
          {!produceLoad && produce.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
              {produce.map((item: any) => (
                <div key={item._id} style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div style={{ width: 44, height: 44, background: '#fff7ed', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', flexShrink: 0 }}>🍊</div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#1a202c' }}>{item.name}</div>
                      <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>{item.location}</div>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
                    <div style={{ background: '#f8fafc', borderRadius: '8px', padding: '0.6rem 0.75rem' }}>
                      <div style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>Quantity</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#1a202c' }}>{Number(item.quantity).toLocaleString()} kg</div>
                    </div>
                    <div style={{ background: '#f8fafc', borderRadius: '8px', padding: '0.6rem 0.75rem' }}>
                      <div style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>Price/kg</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#f97316' }}>₹{item.pricePerKg}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>By: <strong>{item.farmerId?.name || 'Farmer'}</strong></div>
                    <div style={{ fontSize: '1rem', fontWeight: 900, color: '#1a202c' }}>₹{(item.quantity * item.pricePerKg).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default TraderDashboard;
