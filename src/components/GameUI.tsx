import { useState, useEffect } from 'react'

export const SKILL_META: Record<string, { label: string; icon: string; color: string; passageLabel?: string }> = {
  vocabulary: { label: 'Vocabulary',    icon: '📖', color: '#7c3aed' },
  reading:    { label: 'Reading',       icon: '📄', color: '#0369a1', passageLabel: 'Reading Passage' },
  listening:  { label: 'Listening',    icon: '🎧', color: '#0f766e', passageLabel: 'Transcript' },
  'listening-a': { label: 'Listening – Section A (Announcements)', icon: '📢', color: '#0f766e', passageLabel: 'Announcement' },
  'listening-b': { label: 'Listening – Section B (Dialogues)',     icon: '🗨️', color: '#0f766e', passageLabel: 'Dialogue' },
  'listening-c': { label: 'Listening – Section C (Talks)',         icon: '🎤', color: '#0f766e', passageLabel: 'Talk / Lecture' },
  grammar:    { label: 'Grammar',      icon: '✏️',  color: '#c2410c' },
  speaking:   { label: 'Speaking',     icon: '💬', color: '#b45309', passageLabel: 'Situation' },
}

// Maps question "section" field to a VSTEP section title
const SECTION_LABELS: Record<string, { title: string; subtitle: string; color: string }> = {
  vocabulary:   { title: 'Vocabulary',                     subtitle: '',                          color: '#7c3aed' },
  reading:      { title: 'Reading Comprehension',          subtitle: 'Read each passage and answer the questions below.', color: '#0369a1' },
  'listening-a':{ title: 'Listening – Part 1',             subtitle: 'You will hear short announcements. Choose the correct answer.', color: '#0f766e' },
  'listening-b':{ title: 'Listening – Part 2',             subtitle: 'You will hear conversations between two people. Choose the correct answer.', color: '#0f766e' },
  'listening-c':{ title: 'Listening – Part 3',             subtitle: 'You will hear talks by a single speaker. Choose the correct answer.', color: '#0f766e' },
  grammar:      { title: 'Language Use (Grammar)',         subtitle: 'Choose the best answer to complete each sentence.',  color: '#c2410c' },
  speaking:     { title: 'Speaking – Social Interaction',  subtitle: 'Choose the most appropriate response for each situation.', color: '#b45309' },
}

export function SectionHeader({ section }: { section?: string | null }) {
  if (!section) return null
  const meta = SECTION_LABELS[section]
  if (!meta) return null
  return (
    <div style={{
      margin: '28px 0 16px',
      padding: '14px 18px',
      borderLeft: `4px solid ${meta.color}`,
      background: meta.color + '0d',
      borderRadius: '0 8px 8px 0',
    }}>
      <div style={{ fontWeight: 800, fontSize: 16, color: meta.color }}>{meta.title}</div>
      {meta.subtitle && <div style={{ fontSize: 13, color: '#64748b', marginTop: 3 }}>{meta.subtitle}</div>}
    </div>
  )
}

export function SkillBadge({ skill }: { skill?: string | null }) {
  if (!skill) return null
  const key = (skill ?? '').toLowerCase()
  const meta = SKILL_META[key] ?? { label: skill, icon: '❓', color: '#6b7280' }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 10px', borderRadius: 99,
      background: meta.color + '18', color: meta.color,
      fontWeight: 700, fontSize: 12, marginBottom: 6,
    }}>
      {meta.icon} {meta.label}
    </span>
  )
}


export function PassageBox({ skill, passage, hideTextForListening }: { skill?: string | null; passage?: string | null; hideTextForListening?: boolean }) {
  const [expanded, setExpanded] = useState(true)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel()
    }
  }, [])

  if (!passage) return null
  const isListening = (skill ?? '').toLowerCase().startsWith('listening')
  const meta = SKILL_META[(skill ?? '').toLowerCase()]
  const label = meta?.passageLabel ?? 'Passage'
  
  const actuallyHideText = isListening && hideTextForListening

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (playing) {
      window.speechSynthesis.cancel()
      setPlaying(false)
      return
    }
    const cleanPassage = passage.replace(/\[Transcript\]/ig, '').trim()
    
    // Remove speaker names before dialogue for better reading 
    // E.g. "Tom: Hello" -> "Hello"
    const noNamesPassage = cleanPassage.replace(/^[A-Z][a-z]+:\s/gm, '')
    
    const utterance = new SpeechSynthesisUtterance(noNamesPassage)
    
    const voices = window.speechSynthesis.getVoices()
    const enVoice = voices.find(v => v.lang.startsWith('en-'))
    if (enVoice) utterance.voice = enVoice
    
    utterance.lang = 'en-US'
    utterance.rate = 0.85
    utterance.onend = () => setPlaying(false)
    utterance.onerror = () => setPlaying(false)
    
    setPlaying(true)
    if (!actuallyHideText) setExpanded(true)
    window.speechSynthesis.speak(utterance)
  }

  return (
    <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, background: '#f8fafc', marginBottom: 12, overflow: 'hidden' }}>
      <div
        onClick={() => { if (!actuallyHideText) setExpanded(e => !e) }}
        style={{ padding: '8px 14px', fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', userSelect: 'none', color: '#475569' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span>📋 {isListening && actuallyHideText ? 'Audio' : label}</span>
          {isListening && (
            <button
              onClick={handlePlay}
              style={{
                background: playing ? '#fee2e2' : '#e0e7ff',
                color: playing ? '#dc2626' : '#4f46e5',
                border: 'none', borderRadius: 6, padding: '4px 10px', fontSize: 12, fontWeight: 'bold', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 4, transition: 'all 0.2s'
              }}
            >
              {playing ? '⏹ Dừng' : '▶️ Bấm để nghe'}
            </button>
          )}
        </div>
        {!actuallyHideText && (
          <span style={{ fontSize: 11 }}>{expanded ? '▲ Thu gọn' : '▼ Mở rộng'}</span>
        )}
      </div>
      {expanded && !actuallyHideText && (
        <div style={{ padding: '2px 14px 12px', whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.7, color: '#1e293b', borderTop: '1px solid #e2e8f0' }}>
          {passage}
        </div>
      )}
      {actuallyHideText && (
        <div style={{ padding: '8px 14px 12px', fontSize: 13, color: '#64748b', fontStyle: 'italic', borderTop: '1px solid #e2e8f0' }}>
          (Nội dung đoạn hội thoại đã được ẩn. Vui lòng bấm Nghe để làm bài.)
        </div>
      )}
    </div>
  )
}
