import { useEffect, useState, useRef } from 'react'
import { translateText } from '@/api/endpoints'

export function DictionaryPopup() {
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null)
  const [text, setText] = useState('')
  const [translation, setTranslation] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const popupRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let timeoutId: any = null

    const handleMouseUp = (e: MouseEvent) => {
      // Don't close if clicking inside the popup
      if (popupRef.current && popupRef.current.contains(e.target as Node)) {
        return
      }

      // Small delay to allow the browser to fully select the text on double-click
      timeoutId = setTimeout(() => {
        const selection = window.getSelection()
        const selectedText = selection?.toString().trim()

        if (selectedText && selectedText.length > 0 && selectedText.length < 50) {
          // Only show if it's a short word or phrase
          setText(selectedText)
          setTranslation(null)
          setLoading(true)

          const range = selection?.getRangeAt(0)
          const rect = range?.getBoundingClientRect()
          if (rect) {
            setPosition({
              x: rect.left + window.scrollX + rect.width / 2,
              y: rect.top + window.scrollY - 10,
            })
          }

          // Fetch translation
          translateText(selectedText)
            .then((res) => setTranslation(res.translation))
            .catch((err: any) => {
              let msg = 'Lỗi dịch.';
              if (err.response?.data) {
                if (typeof err.response.data === 'string') {
                  msg = err.response.data;
                } else {
                  msg = err.response.data.detail || err.response.data.message || JSON.stringify(err.response.data);
                }
              } else if (err.message) {
                msg = err.message;
              }
              // Truncate if too long so it fits in the popup
              if (msg.length > 150) msg = msg.substring(0, 150) + '...';
              
              setTranslation(`Lỗi: ${msg}`)
            })
            .finally(() => setLoading(false))
        } else {
          setPosition(null)
        }
      }, 50)
    }

    const handleMouseDown = (e: MouseEvent) => {
      // Clear popup early on new click outside
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        setPosition(null)
      }
    }

    document.addEventListener('mouseup', handleMouseUp)
    document.addEventListener('mousedown', handleMouseDown)
    
    return () => {
      document.removeEventListener('mouseup', handleMouseUp)
      document.removeEventListener('mousedown', handleMouseDown)
      clearTimeout(timeoutId)
    }
  }, [])

  if (!position) return null

  return (
    <div
      ref={popupRef}
      style={{
        position: 'absolute',
        top: position.y,
        left: position.x,
        transform: 'translate(-50%, -100%)',
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: '8px',
        padding: '10px 14px',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
        zIndex: 9999,
        maxWidth: 300,
        minWidth: 160,
        fontSize: '14px',
        pointerEvents: 'auto',
      }}
    >
      <div style={{ fontWeight: 700, color: '#4f46e5', marginBottom: 6, fontSize: 13, borderBottom: '1px solid #f1f5f9', paddingBottom: 4 }}>
        {text}
      </div>
      {loading ? (
        <div style={{ color: '#64748b', fontSize: 13, fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="spinner" style={{ width: 12, height: 12, border: '2px solid #e2e8f0', borderTopColor: '#4f46e5', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          Đang dịch...
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      ) : (
        <div style={{ color: '#1e293b', lineHeight: 1.5 }}>{translation}</div>
      )}
      
      {/* Tooltip Arrow */}
      <div
        style={{
          position: 'absolute',
          bottom: '-5px',
          left: '50%',
          transform: 'translateX(-50%) rotate(45deg)',
          width: '10px',
          height: '10px',
          background: '#fff',
          borderRight: '1px solid #e2e8f0',
          borderBottom: '1px solid #e2e8f0',
        }}
      />
    </div>
  )
}
