import { useState, useEffect, useRef } from 'react';
import { Truck, MapPin, Package, AlertCircle, CheckCircle, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const BACKEND_URL = 'http://localhost:5000';
const ORS_KEY = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjNjYzBlYjIwNTlmODRjOGRiMDZkMDhlYjM0ODc3NDY5IiwiaCI6Im11cm11cjY0In0=';

const QUICK_PINCODES = [
  { label: 'Nagpur APMC',     pincode: '440018' },
  { label: 'Pune APMC',       pincode: '411011' },
  { label: 'Mumbai Market',   pincode: '400002' },
  { label: 'Nashik APMC',     pincode: '422001' },
  { label: 'Amravati APMC',   pincode: '444601' },
  { label: 'Aurangabad APMC', pincode: '431001' },
];

const VEHICLES = [
  { value: 'pickup', label: 'Pickup',      maxKg: 500,   baseFare: 200, ratePerKm: 15, icon: '🛻' },
  { value: 'mini',   label: 'Mini Truck',  maxKg: 1500,  baseFare: 300, ratePerKm: 20, icon: '🚚' },
  { value: 'large',  label: 'Large Truck', maxKg: 99999, baseFare: 500, ratePerKm: 30, icon: '🚛' },
];

const suggestVehicle = (kg: number) => {
  if (kg <= 500)  return 'pickup';
  if (kg <= 1500) return 'mini';
  return 'large';
};

declare const L: any;

const TransportBooking = () => {
  const { token, user } = useAuth();

  const [sourcePincode, setSourcePincode] = useState('');
  const [destPincode,   setDestPincode]   = useState('');
  const [weight,        setWeight]        = useState('');
  const [vehicle,       setVehicle]       = useState('pickup');
  const [computing,     setComputing]     = useState(false);
  const [result,        setResult]        = useState<any>(null);
  const [error,         setError]         = useState('');
  const [linkedOrders,  setLinkedOrders]  = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState('');
  const [bookingMsg,    setBookingMsg]    = useState('');

  const mapRef     = useRef<any>(null);
  const mapInst    = useRef<any>(null);
  const routeLayer = useRef<any>(null);
  const markerSrc  = useRef<any>(null);
  const markerDst  = useRef<any>(null);

  // Load Leaflet dynamically
  useEffect(() => {
    if ((window as any).L) { initMap(); return; }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet/dist/leaflet.css';
    document.head.appendChild(link);
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet/dist/leaflet.js';
    script.onload = () => initMap();
    document.head.appendChild(script);
  }, []);

  const initMap = () => {
    if (!mapRef.current || mapInst.current) return;
    mapInst.current = L.map(mapRef.current).setView([19.7515, 75.7139], 6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap'
    }).addTo(mapInst.current);
  };

  // When map container mounts after Leaflet already loaded
  useEffect(() => {
    if ((window as any).L && mapRef.current && !mapInst.current) initMap();
  });

  // Fetch pending orders to optionally link
  useEffect(() => {
    if (!token) return;
    const ep = user?.role === 'farmer'
      ? `${BACKEND_URL}/api/farmer/transactions`
      : `${BACKEND_URL}/api/buyer/transactions`;
    fetch(ep, { headers: { 'x-auth-token': token } })
      .then(r => r.ok ? r.json() : [])
      .then(data => setLinkedOrders(
        Array.isArray(data)
          ? data.filter((o: any) => ['Deposited', 'In Transit'].includes(o.escrowStatus))
          : []
      ))
      .catch(() => {});
  }, [token]);

  const handleWeightChange = (v: string) => {
    setWeight(v);
    if (v) setVehicle(suggestVehicle(Number(v)));
  };

  const geocode = async (pincode: string): Promise<[number, number]> => {
    const res  = await fetch(`https://nominatim.openstreetmap.org/search?postalcode=${pincode}&country=India&format=json`);
    const data = await res.json();
    if (!data.length) throw new Error(`Pincode ${pincode} not found. Check and try again.`);
    return [parseFloat(data[0].lon), parseFloat(data[0].lat)];
  };

  const pinMarker = (coords: [number, number], color: string, label: string) =>
    L.marker([coords[1], coords[0]], {
      icon: L.divIcon({
        className: '',
        html: `<div style="background:${color};width:16px;height:16px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.35)" title="${label}"></div>`,
        iconSize: [16, 16], iconAnchor: [8, 8],
      })
    });

  const calculateRoute = async () => {
    if (!sourcePincode.trim() || !destPincode.trim() || !weight) {
      setError('Please fill source pincode, destination pincode, and weight.'); return;
    }
    setError(''); setResult(null); setBookingMsg(''); setComputing(true);
    if ((window as any).L && mapRef.current && !mapInst.current) initMap();
    try {
      const [src, dst] = await Promise.all([geocode(sourcePincode.trim()), geocode(destPincode.trim())]);

      const orsRes = await fetch('https://api.openrouteservice.org/v2/directions/driving-car/geojson', {
        method: 'POST',
        headers: { Authorization: ORS_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ coordinates: [src, dst] }),
      });
      const ors = await orsRes.json();
      if (!ors.features?.length) throw new Error('Route could not be calculated between these locations.');

      const distKm  = ors.features[0].properties.summary.distance / 1000;
      const durMin  = Math.round(ors.features[0].properties.summary.duration / 60);
      const v       = VEHICLES.find(x => x.value === vehicle)!;
      const cost    = v.baseFare + distKm * v.ratePerKm + Number(weight) * 2;

      setResult({ distKm: distKm.toFixed(1), durMin, cost: Math.round(cost), v, src, dst });

      if (mapInst.current) {
        if (routeLayer.current) mapInst.current.removeLayer(routeLayer.current);
        if (markerSrc.current)  mapInst.current.removeLayer(markerSrc.current);
        if (markerDst.current)  mapInst.current.removeLayer(markerDst.current);
        routeLayer.current = L.geoJSON(ors, { style: { color: '#f97316', weight: 5, opacity: 0.9 } }).addTo(mapInst.current);
        markerSrc.current  = pinMarker(src, '#10b981', `Source: ${sourcePincode}`).addTo(mapInst.current);
        markerDst.current  = pinMarker(dst, '#f97316', `Dest: ${destPincode}`).addTo(mapInst.current);
        mapInst.current.fitBounds(routeLayer.current.getBounds(), { padding: [40, 40] });
      }
    } catch (e: any) {
      setError(e.message || 'Failed to calculate route.');
    } finally {
      setComputing(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '0.8rem 1rem', background: '#f7fafc',
    border: '1.5px solid #e2e8f0', borderRadius: '10px', fontSize: '0.9rem',
    color: '#2d3748', outline: 'none', boxSizing: 'border-box',
  };
  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#718096',
    textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.4rem',
  };

  return (
    <div style={{ padding: '2rem 2.5rem', background: '#f5f7fa', minHeight: '100vh' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#1a202c', margin: 0, letterSpacing: '-0.5px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: 40, height: 40, background: '#f97316', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Truck size={22} color="white" />
          </div>
          Transport Booking
        </h1>
        <p style={{ color: '#4a5568', fontSize: '0.95rem', marginTop: '0.3rem' }}>
          Calculate route, cost, and book a vehicle for your orange shipment.
        </p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: '2rem', alignItems: 'start' }}>

        {/* LEFT: Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

          {/* Link to active order */}
          {linkedOrders.length > 0 && (
            <div style={{ background: 'white', borderRadius: '14px', padding: '1.25rem 1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
              <label style={labelStyle}><Package size={11} style={{ display: 'inline', marginRight: 4 }} />Link to an active order</label>
              <div style={{ position: 'relative' }}>
                <select value={selectedOrder} onChange={e => {
                    setSelectedOrder(e.target.value);
                    const o = linkedOrders.find((x: any) => x._id === e.target.value);
                    if (o?.produceId?.quantity) handleWeightChange(String(o.produceId.quantity));
                  }}
                  style={{ ...inputStyle, appearance: 'none', cursor: 'pointer' }}>
                  <option value="">— Select an order —</option>
                  {linkedOrders.map((o: any) => (
                    <option key={o._id} value={o._id}>
                      {o.produceId?.name || 'Produce'} · {o.produceId?.quantity || '?'} kg · {o.escrowStatus}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#a0aec0', pointerEvents: 'none' }} />
              </div>
              {selectedOrder && <p style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 700, marginTop: '0.35rem' }}>✓ Weight auto-filled from order</p>}
            </div>
          )}

          {/* Route form */}
          <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#1a202c', margin: '0 0 1.25rem 0' }}>Route Details</h3>

            <div style={{ marginBottom: '1rem' }}>
              <label style={labelStyle}>📍 Source Pincode</label>
              <input type="text" maxLength={6} value={sourcePincode} placeholder="e.g. 440018"
                onChange={e => setSourcePincode(e.target.value.replace(/\D/g, ''))} style={inputStyle} />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.45rem' }}>
                {QUICK_PINCODES.slice(0, 3).map(q => (
                  <button key={q.pincode} onClick={() => setSourcePincode(q.pincode)}
                    style={{ fontSize: '0.68rem', padding: '0.2rem 0.55rem', borderRadius: '6px', border: '1px solid #e2e8f0', background: sourcePincode === q.pincode ? '#fff7ed' : '#f8fafc', color: sourcePincode === q.pincode ? '#f97316' : '#718096', cursor: 'pointer', fontWeight: 600 }}>
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={labelStyle}>🏁 Destination Pincode</label>
              <input type="text" maxLength={6} value={destPincode} placeholder="e.g. 411011"
                onChange={e => setDestPincode(e.target.value.replace(/\D/g, ''))} style={inputStyle} />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.45rem' }}>
                {QUICK_PINCODES.slice(3).map(q => (
                  <button key={q.pincode} onClick={() => setDestPincode(q.pincode)}
                    style={{ fontSize: '0.68rem', padding: '0.2rem 0.55rem', borderRadius: '6px', border: '1px solid #e2e8f0', background: destPincode === q.pincode ? '#fff7ed' : '#f8fafc', color: destPincode === q.pincode ? '#f97316' : '#718096', cursor: 'pointer', fontWeight: 600 }}>
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={labelStyle}>⚖️ Weight (kg)</label>
              <input type="number" min={1} value={weight} placeholder="e.g. 500"
                onChange={e => handleWeightChange(e.target.value)} style={inputStyle} />
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={labelStyle}>🚛 Vehicle</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.5rem' }}>
                {VEHICLES.map(v => (
                  <button key={v.value} onClick={() => setVehicle(v.value)}
                    style={{ padding: '0.65rem 0.3rem', borderRadius: '10px', border: `2px solid ${vehicle === v.value ? '#f97316' : '#e2e8f0'}`, background: vehicle === v.value ? '#fff7ed' : 'white', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
                    <span style={{ fontSize: '1.4rem' }}>{v.icon}</span>
                    <span style={{ fontSize: '0.68rem', fontWeight: 800, color: vehicle === v.value ? '#f97316' : '#718096' }}>{v.label}</span>
                    <span style={{ fontSize: '0.62rem', color: '#a0aec0' }}>≤{v.maxKg === 99999 ? '∞' : v.maxKg}kg</span>
                  </button>
                ))}
              </div>
              <div style={{ background: '#f8fafc', borderRadius: '8px', padding: '0.6rem 0.9rem', marginTop: '0.6rem', fontSize: '0.76rem', color: '#718096' }}>
                {(() => { const v = VEHICLES.find(x => x.value === vehicle)!; return `${v.icon} ₹${v.baseFare} base + ₹${v.ratePerKm}/km + ₹2/kg`; })()}
              </div>
            </div>

            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px', padding: '0.65rem 1rem', marginBottom: '1rem', fontSize: '0.8rem', color: '#dc2626', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} /> {error}
              </div>
            )}

            <button onClick={calculateRoute} disabled={computing}
              style={{ width: '100%', padding: '0.9rem', background: computing ? '#fdba74' : '#f97316', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '0.95rem', cursor: computing ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              {computing
                ? <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /> Calculating…</>
                : <><MapPin size={16} /> Calculate Route & Cost</>}
            </button>
          </div>

          {/* Result */}
          {result && (
            <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', boxShadow: '0 4px 16px rgba(249,115,22,0.12)', border: '2px solid #f97316' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#1a202c', margin: '0 0 1rem 0' }}>Booking Summary</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ background: '#fff7ed', borderRadius: '10px', padding: '0.85rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.62rem', fontWeight: 800, color: '#f97316', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Distance</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1a202c' }}>{result.distKm} km</div>
                </div>
                <div style={{ background: '#f0fdf4', borderRadius: '10px', padding: '0.85rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.62rem', fontWeight: 800, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Est. Time</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1a202c' }}>{result.durMin} min</div>
                </div>
              </div>
              <div style={{ background: '#1a202c', borderRadius: '10px', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.5)', fontWeight: 700, marginBottom: '0.2rem' }}>Total Transport Cost</div>
                  <div style={{ fontSize: '1.7rem', fontWeight: 900, color: '#f97316' }}>₹{Number(result.cost).toLocaleString()}</div>
                </div>
                <span style={{ fontSize: '2.2rem' }}>{result.v.icon}</span>
              </div>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginBottom: '1rem', lineHeight: 1.6 }}>
                ₹{result.v.baseFare} base + ₹{Math.round(parseFloat(result.distKm) * result.v.ratePerKm)} distance charge + ₹{Math.round(Number(weight) * 2)} weight charge
              </div>
              {bookingMsg ? (
                <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '0.75rem 1rem', fontSize: '0.82rem', color: '#166534', fontWeight: 700, display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <CheckCircle size={14} style={{ flexShrink: 0 }} /> {bookingMsg}
                </div>
              ) : (
                <button onClick={() => setBookingMsg(`✓ Booked! ${result.v.icon} ${result.v.label} · ${result.distKm} km · ₹${result.cost}${selectedOrder ? ' · Linked to order' : ''}`)}
                  style={{ width: '100%', padding: '0.85rem', background: '#1a202c', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <Truck size={16} /> Confirm Booking
                </button>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: Map */}
        <div style={{ position: 'sticky', top: '1.5rem' }}>
          <div style={{ background: 'white', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#1a202c', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={16} color="#f97316" /> Route Map
              </div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600 }}>
                {result ? `${result.distKm} km · ${result.durMin} min` : 'Enter pincodes to plot route'}
              </div>
            </div>
            <div ref={mapRef} style={{ height: '480px', width: '100%' }} />
            <div style={{ padding: '0.7rem 1.5rem', background: '#f8fafc', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600, alignItems: 'center' }}>
              <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#10b981', marginRight: 4, verticalAlign: 'middle' }} />Source</span>
              <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#f97316', marginRight: 4, verticalAlign: 'middle' }} />Destination</span>
              <span><span style={{ display: 'inline-block', width: 22, height: 3, background: '#f97316', marginRight: 4, verticalAlign: 'middle' }} />Driving route</span>
              <span style={{ marginLeft: 'auto' }}>© OpenStreetMap · OpenRouteService</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '1rem', marginTop: '1rem' }}>
            {VEHICLES.map(v => (
              <div key={v.value} style={{ background: 'white', borderRadius: '12px', padding: '1rem', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', border: `2px solid ${vehicle === v.value ? '#f97316' : '#f1f5f9'}`, textAlign: 'center', cursor: 'pointer' }}
                onClick={() => setVehicle(v.value)}>
                <div style={{ fontSize: '1.6rem', marginBottom: '0.3rem' }}>{v.icon}</div>
                <div style={{ fontWeight: 800, fontSize: '0.85rem', color: vehicle === v.value ? '#f97316' : '#1a202c' }}>{v.label}</div>
                <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.2rem' }}>₹{v.ratePerKm}/km · Base ₹{v.baseFare}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg);}}`}</style>
    </div>
  );
};

export default TransportBooking;
