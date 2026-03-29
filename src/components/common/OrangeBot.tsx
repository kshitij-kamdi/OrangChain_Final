import { useState, useRef, useEffect } from 'react'
import { MessageCircle, X, Send, Bot, Loader, AlertCircle } from 'lucide-react'

const ML_BASE = 'http://localhost:8000'

interface ChatMsg {
  role: 'user' | 'bot'
  text: string
  pending?: boolean
}

interface ToolEvent {
  type: string
  name?: string
  input?: Record<string, unknown>
  output?: string
  question?: string
  text?: string
  session_id?: string
}

export default function OrangeBot() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMsg[]>([
    { role: 'bot', text: '🍊 Namaste! Main OrangeBot hoon. Apna location aur quantity batao — best market price, cold storage, ya demand signal — sab help karunga!' }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [awaitingHuman, setAwaitingHuman] = useState(false)
  const [toolStatus, setToolStatus] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, toolStatus])

  async function sendMessage(msg?: string) {
    const text = (msg ?? input).trim()
    if (!text || loading) return
    setInput('')
    setLoading(true)
    setToolStatus('')
    setAwaitingHuman(false)

    // Add user message
    setMessages(prev => [...prev, { role: 'user', text }])
    // Add pending bot message
    setMessages(prev => [...prev, { role: 'bot', text: '', pending: true }])

    try {
      abortRef.current?.abort()
      abortRef.current = new AbortController()

      const params = new URLSearchParams({ message: text })
      if (sessionId) params.set('session_id', sessionId)

      const response = await fetch(`${ML_BASE}/agent/stream?${params}`, {
        signal: abortRef.current.signal
      })

      if (!response.ok) throw new Error('Agent offline')

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let botText = ''

      while (reader) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const evt: ToolEvent = JSON.parse(line.slice(6))

            if (evt.type === 'tool_call') {
              setToolStatus(`🔧 Calling ${evt.name}…`)
            } else if (evt.type === 'tool_result') {
              setToolStatus(`✅ ${evt.name} done`)
            } else if (evt.type === 'answer' && evt.text) {
              botText += evt.text
              setMessages(prev => {
                const copy = [...prev]
                const last = copy[copy.length - 1]
                if (last?.pending) copy[copy.length - 1] = { role: 'bot', text: botText, pending: true }
                return copy
              })
            } else if (evt.type === 'human_input_needed' && evt.question) {
              botText = evt.question
              setAwaitingHuman(true)
              setMessages(prev => {
                const copy = [...prev]
                copy[copy.length - 1] = { role: 'bot', text: botText }
                return copy
              })
            } else if (evt.type === 'done') {
              if (evt.session_id) setSessionId(evt.session_id)
              setMessages(prev => {
                const copy = [...prev]
                if (copy[copy.length - 1]?.pending) copy[copy.length - 1] = { role: 'bot', text: botText || '(No response)' }
                return copy
              })
              setToolStatus('')
            }
          } catch { /* parse error, skip */ }
        }
      }
    } catch (err: unknown) {
      const errorMsg = (err instanceof Error && err.name === 'AbortError')
        ? null
        : '⚠️ OrangeBot is offline. Make sure the ML server is running on port 8000.'
      if (errorMsg) {
        setMessages(prev => {
          const copy = [...prev]
          copy[copy.length - 1] = { role: 'bot', text: errorMsg }
          return copy
        })
      }
      setToolStatus('')
    } finally {
      setLoading(false)
      // Ensure pending is cleared
      setMessages(prev => {
        const copy = [...prev]
        if (copy[copy.length - 1]?.pending) copy[copy.length - 1] = { ...copy[copy.length - 1], pending: false }
        return copy
      })
    }
  }

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setOpen(v => !v)}
        title="OrangeBot — AI Assistant"
        style={{
          position: 'fixed', bottom: '24px', right: '24px', zIndex: 999,
          width: 60, height: 60, borderRadius: '50%',
          background: 'linear-gradient(135deg, #f97316, #ea580c)',
          border: 'none', cursor: 'pointer', boxShadow: '0 8px 24px rgba(249,115,22,0.45)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'transform .2s, box-shadow .2s',
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.1)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 12px 32px rgba(249,115,22,0.55)' }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 24px rgba(249,115,22,0.45)' }}
      >
        {open ? <X size={24} color="white" /> : <MessageCircle size={26} color="white" />}
        {/* pulsing ring */}
        {!open && (
          <span style={{ position: 'absolute', width: 60, height: 60, borderRadius: '50%', border: '2px solid rgba(249,115,22,0.5)', animation: 'orangebot-pulse 1.8s ease-out infinite' }} />
        )}
      </button>

      {/* Chat Window */}
      {open && (
        <div style={{
          position: 'fixed', bottom: '100px', right: '24px', zIndex: 1000,
          width: '360px', height: '500px', background: 'white',
          borderRadius: '20px', boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
          display: 'flex', flexDirection: 'column', border: '1px solid #e2e8f0',
          overflow: 'hidden', animation: 'orangebot-slide-in .25s ease-out'
        }}>
          {/* Header */}
          <div style={{ background: 'linear-gradient(135deg, #f97316, #ea580c)', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Bot size={20} color="white" />
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ color: 'white', fontWeight: 800, fontSize: '0.95rem', margin: 0 }}>OrangeBot 🍊</p>
              <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.7rem', margin: 0 }}>AI assistant for orange farmers</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 8, height: 8, background: '#86efac', borderRadius: '50%' }} />
              <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.7rem', fontWeight: 600 }}>Online</span>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', gap: 8 }}>
                {m.role === 'bot' && (
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#fff7ed', border: '1px solid #fed7aa', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                    {m.pending ? <Loader size={12} color="#f97316" style={{ animation: 'spin 1s linear infinite' }} /> : <Bot size={13} color="#f97316" />}
                  </div>
                )}
                <div style={{
                  maxWidth: '78%', background: m.role === 'user' ? 'linear-gradient(135deg,#f97316,#ea580c)' : '#f8fafc',
                  color: m.role === 'user' ? 'white' : '#1e293b',
                  borderRadius: m.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  padding: '10px 13px', fontSize: '0.84rem', lineHeight: 1.45, boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                  border: m.role === 'bot' ? '1px solid #e2e8f0' : 'none',
                  whiteSpace: 'pre-wrap', wordBreak: 'break-word'
                }}>
                  {m.text || (m.pending ? '…' : '')}
                </div>
              </div>
            ))}

            {/* tool status */}
            {toolStatus && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#94a3b8', fontSize: '0.75rem', padding: '4px 8px' }}>
                <Loader size={12} style={{ animation: 'spin 1s linear infinite', flexShrink: 0 }} />
                {toolStatus}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Awaiting human note */}
          {awaitingHuman && (
            <div style={{ padding: '6px 14px', background: '#fffbeb', borderTop: '1px solid #fde68a', display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertCircle size={14} color="#d97706" />
              <span style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 600 }}>Please provide more info to continue</span>
            </div>
          )}

          {/* Quick Prompts */}
          {messages.length <= 1 && (
            <div style={{ padding: '0 12px 8px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {['Best price for 100 kg in Nagpur', 'Cold storage near Pune', 'Compare all markets today'].map(q => (
                <button key={q} onClick={() => sendMessage(q)} style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '20px', padding: '4px 10px', fontSize: '0.72rem', color: '#ea580c', cursor: 'pointer', fontWeight: 600 }}>{q}</button>
              ))}
            </div>
          )}

          {/* Input */}
          <div style={{ padding: '10px 12px', borderTop: '1px solid #e2e8f0', display: 'flex', gap: 8 }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              placeholder={awaitingHuman ? 'Answer the question…' : 'Ask about price, market, storage…'}
              disabled={loading}
              style={{ flex: 1, border: '1px solid #e2e8f0', borderRadius: '12px', padding: '9px 13px', fontSize: '0.84rem', outline: 'none', background: loading ? '#f8fafc' : 'white' }}
            />
            <button
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              style={{ background: loading || !input.trim() ? '#e2e8f0' : 'linear-gradient(135deg,#f97316,#ea580c)', color: loading || !input.trim() ? '#94a3b8' : 'white', border: 'none', borderRadius: '12px', width: 42, height: 42, cursor: loading || !input.trim() ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all .2s' }}>
              <Send size={16} />
            </button>
          </div>
        </div>
      )}

      {/* CSS animations */}
      <style>{`
        @keyframes orangebot-pulse {
          0%   { transform: scale(1);   opacity: 1; }
          100% { transform: scale(1.7); opacity: 0; }
        }
        @keyframes orangebot-slide-in {
          from { opacity: 0; transform: translateY(12px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0)   scale(1); }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
      `}</style>
    </>
  )
}
