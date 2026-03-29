import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, RefreshCw, Plus, Package, Trash2, Truck, TrendingUp, ChevronDown, Activity, ChevronRight, MoreVertical, BarChart2 } from 'lucide-react';
import { ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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

const STATUS_STEPS = ['Pending Deposit', 'Deposited', 'In Transit', 'Delivered', 'Payment Released'];
const statusColor  = (s: string) => {
  if (s === 'Payment Released') return '#16a34a'; // green
  if (s === 'Delivered')        return '#3b82f6'; // blue
  if (s === 'In Transit')       return '#f59e0b'; // yellow
  if (s === 'Deposited')        return '#ea580c'; // orange
  return '#94a3b8'; // gray
};

const FarmerDashboard = ({ initialTab = 'list' }: { initialTab?: string }) => {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState(initialTab);

  // ── Publish Listing form ──────────────────────────────────────────────
  const [produceName,  setProduceName]  = useState('Nagpur Orange');
  const [quantity,     setQuantity]     = useState('');
  const [pricePerKg,   setPricePerKg]   = useState('');
  const [pickupDate,   setPickupDate]   = useState('');
  const [location,     setLocation]     = useState('Nagpur, Maharashtra'); // Default retained for logic
  const [listing,      setListing]      = useState(false);
  const [listMsg,      setListMsg]      = useState('');
  const [listErr,      setListErr]      = useState('');

  // ── My Listings ──────────────────────────────────────────────────────
  const [myListings,   setMyListings]   = useState<any[]>([]);
  const [loadingList,  setLoadingList]  = useState(false);

  // ── Sales & Orders ───────────────────────────────────────────────────
  const [orders,       setOrders]       = useState<any[]>([]);
  const [loadingOrders,setLoadingOrders]= useState(false);
  const [shipMsg,      setShipMsg]      = useState<Record<string,string>>({});
  const [shipLoading,  setShipLoading]  = useState<Record<string,boolean>>({});

  // ── Price Forecast / Recommendation ──────────────────────────────────
  const [predMarket,   setPredMarket]   = useState('Nagpur APMC');
  const [predDate,     setPredDate]     = useState(todayISO());
  const [mlData,       setMlData]       = useState<any>(null);
  const [predLoading,  setPredLoading]  = useState(false);
  const [predError,    setPredError]    = useState('');
  const [forecastData, setForecastData] = useState<any[]>([]);

  useEffect(() => {
    if (activeTab === 'mylistings') fetchMyListings();
    if (activeTab === 'orders')     fetchOrders();
    if (activeTab === 'prediction') fetchPrediction();
  }, [activeTab]);

  const fetchMyListings = async () => {
    setLoadingList(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/farmer/produce`, { headers: { 'x-auth-token': token || '' } });
      if (res.ok) setMyListings(await res.json()); else setMyListings([]);
    } catch { setMyListings([]); }
    finally { setLoadingList(false); }
  };

  const deleteListing = async (id: string) => {
    try {
      await fetch(`${BACKEND_URL}/api/farmer/produce/${id}`, { method: 'DELETE', headers: { 'x-auth-token': token || '' } });
      fetchMyListings();
    } catch {}
  };

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/farmer/transactions`, { headers: { 'x-auth-token': token || '' } });
      if (res.ok) setOrders(await res.json()); else setOrders([]);
    } catch { setOrders([]); }
    finally { setLoadingOrders(false); }
  };

  const confirmShipment = async (txId: string) => {
    setShipLoading(prev => ({ ...prev, [txId]: true }));
    setShipMsg(prev => ({ ...prev, [txId]: '' }));
    try {
      const res = await fetch(`${BACKEND_URL}/api/farmer/transactions/${txId}/ship`, { method: 'PATCH', headers: { 'x-auth-token': token || '' } });
      const data = await res.json();
      if (res.ok) {
        setShipMsg(prev => ({ ...prev, [txId]: '✓ Shipment confirmed! Status updated to In Transit.' }));
        fetchOrders();
      } else {
        setShipMsg(prev => ({ ...prev, [txId]: data.msg || 'Failed to confirm shipment.' }));
      }
    } catch {
      setShipMsg(prev => ({ ...prev, [txId]: 'Backend unreachable.' }));
    } finally {
      setShipLoading(prev => ({ ...prev, [txId]: false }));
    }
  };

  const handlePublish = async () => {
    setListErr(''); setListMsg('');
    if (!produceName.trim() || !quantity || !pricePerKg) {
      setListErr('Please fill in crop type, quantity, and price.'); return;
    }
    setListing(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/farmer/produce`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-auth-token': token || '' },
        body: JSON.stringify({ name: produceName.trim(), quantity: Number(quantity), pricePerKg: Number(pricePerKg), location: location.trim() })
      });
      const data = await res.json();
      if (res.ok) { setListMsg('✓ Listing published successfully!'); setQuantity(''); setPricePerKg(''); setLocation('Nagpur, Maharashtra'); }
      else { setListErr(data.msg || 'Failed to publish listing.'); }
    } catch { setListErr('Backend unreachable. Check connection.'); }
    finally { setListing(false); }
  };

  const fetchPrediction = async () => {
    setPredLoading(true); setPredError(''); setMlData(null);
    try {
      const r1 = await fetch(`${ML_URL}/predict?market=${encodeURIComponent(predMarket)}&date=${predDate}`);
      if (!r1.ok) throw new Error(`HTTP ${r1.status}`);
      setMlData(await r1.json());
      const r2 = await fetch(`${ML_URL}/forecast?market=${encodeURIComponent(predMarket)}&days=7`);
      if (r2.ok) setForecastData((await r2.json()).forecast ?? []);
    } catch (e: any) {
      setPredError(e.message || 'Error connecting to ML subsystem.');
    } finally { setPredLoading(false); }
  };

  const chartData = forecastData.map((d: any) => ({
    name: d.date.slice(5), modal: d.modal_price, min: d.min_price, max: d.max_price
  }));

  const inputClass = {
    width: '100%', padding: '1.25rem 1rem', background: '#f8fafc', 
    border: 'none', borderRadius: '12px', fontSize: '0.95rem', 
    fontWeight: 500, color: '#1e293b', outline: 'none', boxSizing: 'border-box' as const
  };
  const labelClass = {
    display: 'block', fontSize: '0.8rem', fontWeight: 700, 
    color: '#64748b', marginBottom: '0.6rem'
  };

  return (
    <div style={{ padding: '2rem 3rem', background: '#f8fafc', minHeight: '100vh', fontFamily: '"Inter", "Outfit", system-ui, sans-serif' }}>
      
      {/* HEADER SECTION */}
      <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.2rem 0', letterSpacing: '-0.5px' }}>Operations Hub</h1>
      <p style={{ color: '#64748b', fontSize: '0.95rem', margin: '0 0 2rem 0', fontWeight: 500 }}>Monitoring harvest efficiency and regional commerce.</p>

      {/* DASHBOARD TABS */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <button onClick={() => setActiveTab('list')} style={{
          padding: '0.75rem 1.5rem', background: activeTab === 'list' ? '#ea580c' : 'white',
          color: activeTab === 'list' ? 'white' : '#475569', border: activeTab === 'list' ? 'none' : '1px solid #e2e8f0', 
          borderRadius: '12px', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
          boxShadow: activeTab === 'list' ? '0 4px 12px rgba(234,88,12,0.25)' : '0 2px 4px rgba(0,0,0,0.02)'
        }}>
          <Plus size={16} strokeWidth={3} /> Publish Listing
        </button>
        {[{ id: 'mylistings', label: `My Listings (${myListings.length || 0})`, icon: Package },
          { id: 'orders', label: `Sales & Orders (${orders.length || 0})`, icon: Activity },
          { id: 'prediction', label: 'Price Prediction', icon: TrendingUp }
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
            padding: '0.75rem 1.5rem', background: activeTab === tab.id ? '#ea580c' : 'white',
            color: activeTab === tab.id ? 'white' : '#475569', border: activeTab === tab.id ? 'none' : '1px solid #e2e8f0', 
            borderRadius: '12px', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
            boxShadow: activeTab === tab.id ? '0 4px 12px rgba(234,88,12,0.25)' : '0 2px 4px rgba(0,0,0,0.02)'
          }}>
            <tab.icon size={16} strokeWidth={activeTab === tab.id ? 3 : 2} /> {tab.label}
          </button>
        ))}
      </div>

      {/* MAIN CONTENT GRID */}
      <div style={{ display: 'grid', gridTemplateColumns: activeTab === 'list' ? 'minmax(0, 1fr) 340px' : '1fr', gap: '2rem' }}>
        
        {/* LEFT COLUMN: Main Tab Content */}
        <div>
          {/* ---> PUBLISH LISTING TAB <--- */}
          {activeTab === 'list' && (
            <>
              {/* Form Card */}
              <div style={{ background: 'white', borderRadius: '24px', padding: '2.5rem', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', marginBottom: '2rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                  <div>
                    <label style={labelClass}>Crop Type</label>
                    <div style={{ position: 'relative' }}>
                      <select value={produceName} onChange={e => setProduceName(e.target.value)} style={{ ...inputClass, appearance: 'none', cursor: 'pointer' }}>
                        <option>Nagpur Orange</option>
                        <option>Amravati Mandarin</option>
                        <option>Sweet Lime (Mosambi)</option>
                      </select>
                      <ChevronDown size={18} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
                    </div>
                  </div>
                  <div>
                    <label style={labelClass}>Quantity (MT)</label>
                    <input type="number" value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="e.g. 45" style={inputClass} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2.5rem' }}>
                  <div>
                    <label style={labelClass}>Target Price (per kg)</label>
                    <div style={{ position: 'relative' }}>
                      <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontWeight: 600 }}>₹</span>
                      <input type="number" value={pricePerKg} onChange={e => setPricePerKg(e.target.value)} placeholder="55.00" style={{ ...inputClass, paddingLeft: '2rem' }} />
                    </div>
                  </div>
                  <div>
                    <label style={labelClass}>Pickup Date</label>
                    <div style={{ position: 'relative' }}>
                      <input type="date" value={pickupDate} onChange={e => setPickupDate(e.target.value)} style={inputClass} required />
                    </div>
                  </div>
                </div>

                {listErr && <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '12px', padding: '1rem', marginBottom: '1.5rem', fontSize: '0.9rem', color: '#dc2626', display: 'flex', gap: '0.5rem', alignItems: 'center', fontWeight: 600 }}><AlertCircle size={18} /> {listErr}</div>}
                {listMsg && <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '12px', padding: '1rem', marginBottom: '1.5rem', fontSize: '0.9rem', color: '#16a34a', fontWeight: 700 }}>{listMsg}</div>}

                <button onClick={handlePublish} disabled={listing} style={{ 
                  width: '100%', padding: '1.25rem', background: listing ? '#fdba74' : '#ea580c', 
                  color: 'white', border: 'none', borderRadius: '12px', fontWeight: 700, fontSize: '1.05rem', 
                  cursor: listing ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
                  boxShadow: '0 10px 25px rgba(234, 88, 12, 0.2)'
                }}>
                  {listing ? 'Processing...' : <><Plus size={20} /> Publish Listing</>}
                </button>
              </div>

              {/* Active Harvests Aesthetic Component */}
              <div style={{ background: 'white', borderRadius: '24px', padding: '2.5rem', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>Active Harvests</h3>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#ea580c', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>View All <ChevronRight size={16} /></span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {/* Mock Item 1 */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9', paddingBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                      <div style={{ width: '64px', height: '64px', borderRadius: '16px', overflow: 'hidden', background: '#ffe4ae' }}>
                        <img src="https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=150&q=80" alt="Oranges" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <div>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.3rem 0' }}>Batch #OR-4402</h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#16a34a', background: '#dcfce7', padding: '0.2rem 0.6rem', borderRadius: '6px' }}>QUALITY: A+</span>
                          <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Nagpur South Orchard</span>
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0f172a' }}>₹4,20,500</div>
                        <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Estimated Valuation</div>
                      </div>
                      <div style={{ width: '80px', height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: '85%', height: '100%', background: '#16a34a' }}></div>
                      </div>
                      <MoreVertical size={20} color="#cbd5e1" cursor="pointer" />
                    </div>
                  </div>

                  {/* Mock Item 2 */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                      <div style={{ width: '64px', height: '64px', borderRadius: '16px', overflow: 'hidden', background: '#ffe4ae' }}>
                        <img src="https://images.unsplash.com/photo-1557800636-894a64c1696f?auto=format&fit=crop&w=150&q=80" alt="Oranges" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <div>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.3rem 0' }}>Batch #OR-4398</h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#ea580c', background: '#ffedd5', padding: '0.2rem 0.6rem', borderRadius: '6px' }}>IN TRANSIT</span>
                          <span style={{ fontSize: '0.85rem', color: '#64748b' }}>East Slope Sector</span>
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0f172a' }}>₹2,85,000</div>
                        <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Settled Price</div>
                      </div>
                      <div style={{ width: '80px', height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: '60%', height: '100%', background: '#ea580c' }}></div>
                      </div>
                      <MoreVertical size={20} color="#cbd5e1" cursor="pointer" />
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ---> OTHER TABS CONTENT <--- */}
          {activeTab === 'mylistings' && (
            <div style={{ background: 'white', borderRadius: '24px', padding: '2.5rem', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>My Active Listings</h2>
                <button onClick={fetchMyListings} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.5rem 0.9rem', fontSize: '0.8rem', fontWeight: 700, color: '#4a5568', cursor: 'pointer' }}>
                  <RefreshCw size={13} style={loadingList ? { animation: 'spin 1s linear infinite' } : {}} /> Refresh
                </button>
              </div>

              {loadingList ? <p style={{color:'#64748b'}}>Loading listings...</p> : myListings.length === 0 ? <p style={{color:'#64748b'}}>No listings found.</p> : (
                <div style={{ display: 'grid', gap: '1rem' }}>
                {myListings.map((item: any) => (
                  <div key={item._id} style={{ background: '#f8fafc', borderRadius: '16px', padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ width: 44, height: 44, background: '#fff7ed', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>🍊</div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0f172a' }}>{item.name}</div>
                        <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{item.location}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Quantity</div>
                        <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{Number(item.quantity).toLocaleString()} kg</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Price/kg</div>
                        <div style={{ fontSize: '1rem', fontWeight: 800, color: '#ea580c' }}>₹{item.pricePerKg}</div>
                      </div>
                      <span style={{ background: item.status === 'Available' ? '#dcfce7' : '#f1f5f9', color: item.status === 'Available' ? '#16a34a' : '#64748b', padding: '0.3rem 0.8rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700 }}>
                        {item.status || 'Available'}
                      </span>
                      {item.status === 'Available' && (
                        <button onClick={() => deleteListing(item._id)} title="Remove listing" style={{ background: '#fef2f2', border: 'none', borderRadius: '8px', padding: '0.5rem', cursor: 'pointer', color: '#ef4444', display: 'flex', alignItems: 'center' }}>
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'orders' && (
            <div style={{ background: 'white', borderRadius: '24px', padding: '2.5rem', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>Sales & Orders</h2>
                <button onClick={fetchOrders} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.5rem 0.9rem', fontSize: '0.8rem', fontWeight: 700, color: '#4a5568', cursor: 'pointer' }}>
                  <RefreshCw size={13} style={loadingOrders ? { animation: 'spin 1s linear infinite' } : {}} /> Refresh
                </button>
              </div>

              {loadingOrders ? <p style={{color:'#64748b'}}>Loading orders...</p> : orders.length === 0 ? <p style={{color:'#64748b'}}>Your sales and orders will appear here.</p> : (
                <div style={{ display: 'grid', gap: '1.25rem' }}>
                {orders.map((order: any) => {
                  const stepIdx = STATUS_STEPS.indexOf(order.escrowStatus);
                  const produce = order.produceId;
                  const canShip = order.escrowStatus === 'Deposited';
                  return (
                    <div key={order._id} style={{ background: '#f8fafc', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0f172a' }}>{produce?.name || 'Produce'}</div>
                          <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.2rem' }}>Buyer: {order.buyerId?.name || 'Unknown'} · {Number(produce?.quantity || 0).toLocaleString()} kg</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0f172a' }}>₹{Number(order.amount).toLocaleString()}</div>
                          <span style={{ color: statusColor(order.escrowStatus), fontWeight: 700, fontSize: '0.8rem' }}>{order.escrowStatus}</span>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div style={{ display: 'flex', alignItems: 'center', marginTop: '0.5rem' }}>
                        {STATUS_STEPS.map((step, i) => {
                          const done = i <= stepIdx;
                          return (
                            <div key={step} style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: '0 0 auto' }}>
                                <div style={{ width: 24, height: 24, borderRadius: '50%', background: done ? '#16a34a' : '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  {done && <span style={{ color: 'white', fontSize: '0.7rem' }}>✓</span>}
                                </div>
                                <div style={{ fontSize: '0.6rem', fontWeight: 700, color: done ? '#0f172a' : '#94a3b8', marginTop: '0.3rem', textAlign: 'center', maxWidth: 64 }}>{step}</div>
                              </div>
                              {i < STATUS_STEPS.length - 1 && <div style={{ flex: 1, height: 2, background: i < stepIdx ? '#16a34a' : '#e2e8f0', marginBottom: '1.1rem' }} />}
                            </div>
                          );
                        })}
                      </div>

                      {canShip && (
                        <div style={{ marginTop: '0.5rem' }}>
                          <button onClick={() => confirmShipment(order._id)} disabled={!!shipLoading[order._id]} style={{ background: shipLoading[order._id] ? '#fdba74' : '#ea580c', color: 'white', border: 'none', padding: '0.75rem 1.5rem', borderRadius: '10px', fontWeight: 700, fontSize: '0.9rem', cursor: shipLoading[order._id] ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {shipLoading[order._id] ? 'Confirming...' : <><Truck size={16} /> Confirm Shipment</>}
                          </button>
                          {shipMsg[order._id] && <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: shipMsg[order._id].startsWith('✓') ? '#16a34a' : '#ef4444', fontWeight: 600 }}>{shipMsg[order._id]}</div>}
                        </div>
                      )}
                    </div>
                  );
                })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'prediction' && (
             <div style={{ background: 'white', borderRadius: '24px', padding: '2.5rem', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
               <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', marginBottom: '1.5rem' }}>7-Day Price Forecast</h2>
               {chartData.length > 0 ? (
                 <ResponsiveContainer width="100%" height={400}>
                   {/* @ts-ignore */}
                   <ComposedChart data={chartData} margin={{ top: 6, right: 10, left: 0, bottom: 0 }}>
                     <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                     <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 600, fill: '#64748b' }} />
                     <YAxis axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(1)}k`} tick={{ fontSize: 11, fontWeight: 600, fill: '#64748b' }} />
                     <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }} />
                     <Line type="monotone" dataKey="modal" name="Modal Price" stroke="#ea580c" strokeWidth={3} dot={{ r: 4, fill: '#ea580c', stroke: 'white', strokeWidth: 2 }} />
                   </ComposedChart>
                 </ResponsiveContainer>
               ) : <p style={{color:'#64748b'}}>Please use the Sell Recommendation widget on the Publish Listing tab to fetch data.</p>}
             </div>
          )}
        </div>

        {/* RIGHT COLUMN: Persistent Widgets (Only show on List tab based on reference) */}
        {activeTab === 'list' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            {/* Sell Recommendation Widget */}
            <div style={{ background: 'white', borderRadius: '24px', padding: '1.75rem', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>Sell Recommendation</h3>
                <TrendingUp size={18} color="#ea580c" />
              </div>
              
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.5rem' }}>Select Mandi</label>
                <div style={{ position: 'relative' }}>
                  <select value={predMarket} onChange={e => setPredMarket(e.target.value)} style={{ width: '100%', padding: '0.85rem 1rem', background: '#f8fafc', border: '1px solid #f1f5f9', borderRadius: '10px', fontSize: '0.9rem', color: '#1e293b', appearance: 'none', outline: 'none', cursor: 'pointer', fontWeight: 500 }}>
                    {ALL_MARKETS.slice(0, 5).map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <ChevronDown size={16} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.5rem' }}>Intended Sale Date</label>
                <div style={{ position: 'relative' }}>
                  <input type="date" value={predDate} onChange={e => setPredDate(e.target.value)} style={{ width: '100%', padding: '0.85rem 1rem', background: '#f8fafc', border: '1px solid #f1f5f9', borderRadius: '10px', fontSize: '0.9rem', color: '#1e293b', outline: 'none', fontWeight: 500 }} />
                </div>
              </div>

              <button onClick={fetchPrediction} disabled={predLoading} style={{ 
                width: '100%', padding: '1rem', background: '#ea580c', color: 'white', 
                border: 'none', borderRadius: '12px', fontWeight: 700, fontSize: '0.95rem', 
                cursor: predLoading ? 'wait' : 'pointer', marginBottom: '1.5rem',
                boxShadow: '0 4px 12px rgba(234,88,12,0.2)'
              }}>
                {predLoading ? 'Analyzing...' : 'Get Recommendation'}
              </button>

              {/* Result Box */}
              {(mlData || predError) && (
                <div style={{ background: '#f8fafc', border: '1px solid #f1f5f9', borderRadius: '16px', padding: '1.25rem', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  {!predError ? (
                    <>
                      <div style={{ background: '#dcfce7', color: '#16a34a', padding: '0.4rem 0.75rem', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 800, marginTop: '2px' }}>
                        SELL
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <BarChart2 size={12} color="#ea580c" /> Analysis Result
                        </div>
                        <p style={{ fontSize: '0.85rem', color: '#64748b', lineHeight: 1.5, margin: 0 }}>
                          Prices are expected to peak in the next {mlData?.demand_signal?.signal?.includes('High') ? '24' : '48'} hours. Market demand in {predMarket.split(' ')[0]} is currently outstripping supply.
                        </p>
                      </div>
                    </>
                  ) : (
                    <div style={{ color: '#ef4444', fontSize: '0.85rem' }}>{predError}</div>
                  )}
                </div>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
};

export default FarmerDashboard;
