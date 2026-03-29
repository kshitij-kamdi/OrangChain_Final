import { useState, useEffect, useRef } from 'react'
import { Search, MessageCircle, X, Send, Users, ShoppingBag, Filter, ChevronDown, Phone } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const ML_BASE = 'http://localhost:8000'
const API_BASE = 'http://localhost:5000/api'

// ─── helpers ──────────────────────────────────────────────────────────────
function apiHeaders(token?: string) {
  return { 'Content-Type': 'application/json', ...(token ? { 'x-auth-token': token } : {}) }
}

// ─── types ────────────────────────────────────────────────────────────────
interface Farmer { farmer_id: string; name: string; mobile: string; city: string; market: string; avg_selling_price: number; quantity_available: number }
interface Trader { trader_id: string; name: string; mobile: string; city: string; market: string; offer_buy_price: number; demand_quantity: number }
interface Message { _id: string; senderId: { _id: string; name: string; role: string }; receiverId: { _id: string; name: string }; text: string; createdAt: string; read: boolean }

// ─── Chat Panel ───────────────────────────────────────────────────────────
function ChatPanel({ contact, onClose, token, currentUser }: { contact: { id?: string; name: string; role?: string } | null; onClose: () => void; token: string; currentUser: any }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const isMLContact = !contact?.id  // ML contacts (farmers.csv / traders.csv) have no DB id

  useEffect(() => {
    if (!contact?.id) return
    fetchMessages()
    const iv = setInterval(fetchMessages, 5000)
    return () => clearInterval(iv)
  }, [contact])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function fetchMessages() {
    if (!contact?.id) return
    try {
      const r = await fetch(`${API_BASE}/messages/conversation/${contact.id}`, { headers: apiHeaders(token) })
      if (r.ok) setMessages(await r.json())
    } catch { /* silent */ }
  }

  async function sendMessage() {
    if (!text.trim() || !contact?.id) return
    setLoading(true)
    try {
      const r = await fetch(`${API_BASE}/messages`, {
        method: 'POST',
        headers: apiHeaders(token),
        body: JSON.stringify({ receiverId: contact.id, text })
      })
      if (r.ok) {
        setText('')
        await fetchMessages()
      }
    } catch { /* silent */ } finally { setLoading(false) }
  }

  return (
    <div style={{ position: 'fixed', bottom: '100px', right: '24px', width: '360px', height: '480px', background: 'white', borderRadius: '20px', boxShadow: '0 20px 60px rgba(0,0,0,0.18)', display: 'flex', flexDirection: 'column', zIndex: 1000, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
      {/* header */}
      <div style={{ background: 'linear-gradient(135deg, #f97316, #ea580c)', padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 800, fontSize: '1rem' }}>{contact?.name?.[0]?.toUpperCase()}</div>
          <div>
            <p style={{ color: 'white', fontWeight: 700, fontSize: '0.9rem', margin: 0 }}>{contact?.name}</p>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.7rem', margin: 0, textTransform: 'capitalize' }}>{contact?.role || 'Contact'}</p>
          </div>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'white' }}><X size={18} /></button>
      </div>

      {/* messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {isMLContact ? (
          <div style={{ textAlign: 'center', marginTop: 60 }}>
            <Phone size={40} style={{ color: '#94a3b8', marginBottom: 8 }} />
            <p style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 600 }}>Call or WhatsApp</p>
            <p style={{ color: '#1e293b', fontWeight: 800, fontSize: '1.1rem', marginTop: 4 }}>{contact?.name}</p>
            <p style={{ color: '#f97316', fontWeight: 700, fontSize: '1rem', marginTop: 8 }}>Contact via phone listed above</p>
            <p style={{ color: '#94a3b8', fontSize: '0.75rem', marginTop: 8 }}>This contact is from the ML marketplace dataset and is not a registered platform user yet.</p>
          </div>
        ) : messages.length === 0 ? (
          <div style={{ textAlign: 'center', marginTop: 60, color: '#94a3b8' }}>
            <MessageCircle size={40} style={{ marginBottom: 8, opacity: 0.4 }} />
            <p style={{ fontSize: '0.85rem' }}>Start the conversation before trading!</p>
          </div>
        ) : messages.map(m => {
          const isMe = m.senderId._id === currentUser?.id
          return (
            <div key={m._id} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
              <div style={{ maxWidth: '75%', background: isMe ? '#f97316' : '#f1f5f9', color: isMe ? 'white' : '#1e293b', borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px', padding: '8px 12px', fontSize: '0.85rem', lineHeight: 1.4 }}>
                <p style={{ margin: 0 }}>{m.text}</p>
                <p style={{ margin: '2px 0 0', fontSize: '0.65rem', opacity: 0.7, textAlign: 'right' }}>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* input */}
      {!isMLContact && (
        <div style={{ padding: '10px 12px', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '8px' }}>
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            placeholder="Type a message..."
            style={{ flex: 1, border: '1px solid #e2e8f0', borderRadius: '12px', padding: '8px 12px', fontSize: '0.85rem', outline: 'none' }}
          />
          <button onClick={sendMessage} disabled={loading || !text.trim()} style={{ background: '#f97316', color: 'white', border: 'none', borderRadius: '12px', width: 40, height: 40, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, opacity: !text.trim() ? 0.5 : 1 }}>
            <Send size={16} />
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Main Marketplace ─────────────────────────────────────────────────────
export default function Marketplace() {
  const { token, user } = useAuth()

  // Tab: farmers | traders
  const [tab, setTab] = useState<'farmers' | 'traders'>('traders')

  // Filters
  const [cityFilter, setCityFilter] = useState('')
  const [minQty, setMinQty] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  // Data
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [traders, setTraders] = useState<Trader[]>([])
  const [loading, setLoading] = useState(false)

  // Chat
  const [chatContact, setChatContact] = useState<{ id?: string; name: string; role?: string } | null>(null)

  const CITIES = ['Nagpur', 'Nashik', 'Pune', 'Mumbai', 'Solapur', 'Sangli', 'Jalgaon', 'Amravati', 'Aurangabad', 'Ahmednagar']

  useEffect(() => { fetchData() }, [tab, cityFilter, minQty, minPrice, maxPrice])

  async function fetchData() {
    setLoading(true)
    try {
      if (tab === 'farmers') {
        const params = new URLSearchParams()
        if (cityFilter) params.set('city', cityFilter)
        if (minQty)     params.set('min_quantity', minQty)
        if (maxPrice)   params.set('max_price', maxPrice)
        const r = await fetch(`${ML_BASE}/farmers?${params}`)
        if (r.ok) { const d = await r.json(); setFarmers(d.data || []) }
      } else {
        const params = new URLSearchParams()
        if (cityFilter) params.set('city', cityFilter)
        if (minPrice)   params.set('min_price', minPrice)
        if (maxPrice)   params.set('max_price', maxPrice)
        const r = await fetch(`${ML_BASE}/traders?${params}`)
        if (r.ok) { const d = await r.json(); setTraders(d.data || []) }
      }
    } catch { /* silent */ } finally { setLoading(false) }
  }

  function clearFilters() {
    setCityFilter(''); setMinQty(''); setMinPrice(''); setMaxPrice('')
  }

  const cardStyle: React.CSSProperties = { background: 'white', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '18px 20px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', transition: 'box-shadow .2s', cursor: 'default' }

  return (
    <div style={{ padding: '2rem 2.5rem', maxWidth: 1200, margin: '0 auto' }}>
      {/* heading */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 900, color: '#1e293b', margin: 0 }}>🍊 Marketplace</h1>
        <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: 4 }}>Find farmers or traders, filter by city & price, and message before you trade.</p>
      </div>

      {/* tabs */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
        {(['traders', 'farmers'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ padding: '0.6rem 1.4rem', borderRadius: '12px', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem', background: tab === t ? '#f97316' : '#f1f5f9', color: tab === t ? 'white' : '#64748b', transition: 'all .2s', display: 'flex', alignItems: 'center', gap: 6 }}>
            {t === 'traders' ? <ShoppingBag size={16} /> : <Users size={16} />}
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* filters bar */}
      <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '16px 20px', marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end' }}>
        <Filter size={16} style={{ color: '#94a3b8', alignSelf: 'center' }} />

        {/* city */}
        <div style={{ position: 'relative' }}>
          <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: 4 }}>CITY</label>
          <select value={cityFilter} onChange={e => setCityFilter(e.target.value)} style={{ appearance: 'none', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '7px 32px 7px 12px', fontSize: '0.85rem', color: '#1e293b', background: 'white', cursor: 'pointer', outline: 'none' }}>
            <option value=''>All Cities</option>
            {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <ChevronDown size={14} style={{ position: 'absolute', right: 10, bottom: 10, color: '#94a3b8', pointerEvents: 'none' }} />
        </div>

        {/* price range */}
        <div>
          <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: 4 }}>MIN PRICE (₹/kg)</label>
          <input type='number' value={minPrice} onChange={e => setMinPrice(e.target.value)} placeholder='0' style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '7px 12px', width: 90, fontSize: '0.85rem', outline: 'none' }} />
        </div>
        <div>
          <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: 4 }}>MAX PRICE (₹/kg)</label>
          <input type='number' value={maxPrice} onChange={e => setMaxPrice(e.target.value)} placeholder='999' style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '7px 12px', width: 90, fontSize: '0.85rem', outline: 'none' }} />
        </div>

        {tab === 'farmers' && (
          <div>
            <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: 4 }}>MIN QUANTITY (kg)</label>
            <input type='number' value={minQty} onChange={e => setMinQty(e.target.value)} placeholder='0' style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '7px 12px', width: 100, fontSize: '0.85rem', outline: 'none' }} />
          </div>
        )}

        <button onClick={clearFilters} style={{ padding: '7px 14px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '10px', fontSize: '0.8rem', color: '#64748b', cursor: 'pointer', fontWeight: 600 }}>Clear</button>
        <div style={{ marginLeft: 'auto', fontSize: '0.8rem', color: '#94a3b8', alignSelf: 'center' }}>
          {loading ? 'Loading…' : `${tab === 'farmers' ? farmers.length : traders.length} results`}
        </div>
      </div>

      {/* cards grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
        {tab === 'traders'
          ? traders.map(t => (
            <div key={t.trader_id} style={cardStyle} onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 8px 24px rgba(249,115,22,0.12)')} onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)')}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 40, height: 40, borderRadius: '10px', background: 'linear-gradient(135deg, #f97316, #ea580c)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 900, fontSize: '1.1rem' }}>{t.name[0]}</div>
                  <div>
                    <p style={{ fontWeight: 800, color: '#1e293b', fontSize: '0.95rem', margin: 0 }}>{t.name}</p>
                    <p style={{ color: '#64748b', fontSize: '0.75rem', margin: 0 }}>{t.city}</p>
                  </div>
                </div>
                <span style={{ background: '#fef3c7', color: '#d97706', fontSize: '0.7rem', fontWeight: 700, padding: '3px 8px', borderRadius: '8px' }}>TRADER</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: 14 }}>
                {[
                  { label: 'Buy Price', value: `₹${t.offer_buy_price}/kg`, color: '#10b981' },
                  { label: 'Demand', value: `${t.demand_quantity} kg`, color: '#3b82f6' },
                  { label: 'Market', value: t.market, color: '#8b5cf6' },
                  { label: 'Mobile', value: t.mobile, color: '#f97316' }
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ background: '#f8fafc', borderRadius: '8px', padding: '8px 10px' }}>
                    <p style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 700, margin: '0 0 2px' }}>{label}</p>
                    <p style={{ fontSize: '0.8rem', fontWeight: 800, color, margin: 0, wordBreak: 'break-word' }}>{value}</p>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setChatContact({ name: t.name, role: 'trader' })}
                style={{ width: '100%', background: 'linear-gradient(135deg, #f97316, #ea580c)', color: 'white', border: 'none', borderRadius: '10px', padding: '9px', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <MessageCircle size={15} /> Message Trader
              </button>
            </div>
          ))
          : farmers.map(f => (
            <div key={f.farmer_id} style={cardStyle} onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 8px 24px rgba(16,185,129,0.12)')} onMouseLeave={e => (e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)')}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 40, height: 40, borderRadius: '10px', background: 'linear-gradient(135deg, #10b981, #059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 900, fontSize: '1.1rem' }}>{f.name[0]}</div>
                  <div>
                    <p style={{ fontWeight: 800, color: '#1e293b', fontSize: '0.95rem', margin: 0 }}>{f.name}</p>
                    <p style={{ color: '#64748b', fontSize: '0.75rem', margin: 0 }}>{f.city}</p>
                  </div>
                </div>
                <span style={{ background: '#d1fae5', color: '#059669', fontSize: '0.7rem', fontWeight: 700, padding: '3px 8px', borderRadius: '8px' }}>FARMER</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: 14 }}>
                {[
                  { label: 'Sell Price', value: `₹${f.avg_selling_price}/kg`, color: '#f97316' },
                  { label: 'Available', value: `${f.quantity_available} kg`, color: '#3b82f6' },
                  { label: 'Market', value: f.market, color: '#8b5cf6' },
                  { label: 'Mobile', value: f.mobile, color: '#10b981' }
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ background: '#f8fafc', borderRadius: '8px', padding: '8px 10px' }}>
                    <p style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 700, margin: '0 0 2px' }}>{label}</p>
                    <p style={{ fontSize: '0.8rem', fontWeight: 800, color, margin: 0, wordBreak: 'break-word' }}>{value}</p>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setChatContact({ name: f.name, role: 'farmer' })}
                style={{ width: '100%', background: 'linear-gradient(135deg, #10b981, #059669)', color: 'white', border: 'none', borderRadius: '10px', padding: '9px', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <MessageCircle size={15} /> Message Farmer
              </button>
            </div>
          ))
        }

        {!loading && (tab === 'farmers' ? farmers.length === 0 : traders.length === 0) && (
          <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '4rem', color: '#94a3b8' }}>
            <Search size={48} style={{ marginBottom: 12, opacity: 0.4 }} />
            <p style={{ fontWeight: 700, fontSize: '1rem' }}>No results found</p>
            <p style={{ fontSize: '0.85rem' }}>Try adjusting your filters</p>
          </div>
        )}
      </div>

      {/* Chat panel */}
      {chatContact && (
        <ChatPanel
          contact={chatContact}
          onClose={() => setChatContact(null)}
          token={token || ''}
          currentUser={user}
        />
      )}
    </div>
  )
}
