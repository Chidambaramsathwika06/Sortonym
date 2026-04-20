import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'

/* ------------------ Circular Timer ------------------ */
const CircularTimer = ({ timeLeft, total }) => {
  const radius = 44
  const circumference = 2 * Math.PI * radius
  const progress = timeLeft / total
  const offset = circumference * (1 - progress)
  const danger = timeLeft <= 10

  return (
    <svg width="104" height="104">
      <circle
        cx="52"
        cy="52"
        r={radius}
        stroke="#E3EDFF"
        strokeWidth="8"
        fill="none"
      />
      <circle
        cx="52"
        cy="52"
        r={radius}
        stroke={danger ? "#FF3B3B" : "#3377FF"}
        strokeWidth="8"
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 1s linear, stroke 0.3s" }}
      />
      <text
        x="52"
        y="58"
        textAnchor="middle"
        fontSize="15"
        fontWeight="700"
        fontFamily="Inter"
        fill={danger ? "#FF3B3B" : "#3377FF"}
      >
        {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}
      </text>
    </svg>
  )
}

function LandingPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const TOTAL_TIME = 90
  const BONUS_RATE = 0.1

  const [anchorWord, setAnchorWord] = useState('')
  const [pool, setPool] = useState([])
  const [synonyms, setSynonyms] = useState([])
  const [antonyms, setAntonyms] = useState([])
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME)
  const [submitted, setSubmitted] = useState(false)
  const [warning, setWarning] = useState('')
  const [loadingRound, setLoadingRound] = useState(true)

  const submitLock = useRef(false)

  /* ---------------- LOAD ROUND ---------------- */
  useEffect(() => {
    async function loadRound() {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_BACKEND_URL}/api/game/round/`
        )
        const data = await res.json()
        setAnchorWord(data.anchor_word)
        setPool(data.words)
        setSynonyms([])
        setAntonyms([])
        setTimeLeft(TOTAL_TIME)
      } catch {
        setWarning('⚠ Unable to load game round.')
      } finally {
        setLoadingRound(false)
      }
    }
    loadRound()
  }, [])

  /* ---------------- TIMER ---------------- */
  useEffect(() => {
    if (submitted || loadingRound) return
    if (timeLeft <= 0) {
      onSubmit(true)
      return
    }
    const timer = setInterval(() => {
      setTimeLeft(t => t - 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [timeLeft, submitted, loadingRound])

  /* ---------------- SCORE ---------------- */
  const calculateScore = useCallback(() => {
    let correct = 0
    let wrong = 0
    synonyms.forEach(w => (w.type === 'syn' ? correct++ : wrong++))
    antonyms.forEach(w => (w.type === 'ant' ? correct++ : wrong++))
    return { correct, wrong, roundScore: correct * 10 }
  }, [synonyms, antonyms])

  /* ---------------- DRAG ---------------- */
  function onDragStart(e, word) {
    e.dataTransfer.setData('word', JSON.stringify(word))
  }
  function allowDrop(e) {
    e.preventDefault()
  }
  function onDrop(e, target) {
    e.preventDefault()
    setWarning('')
    const word = JSON.parse(e.dataTransfer.getData('word'))

    if (target === 'syn' && synonyms.length >= 4) {
      setWarning('Max 4 synonyms')
      return
    }
    if (target === 'ant' && antonyms.length >= 4) {
      setWarning('Max 4 antonyms')
      return
    }

    setPool(p => p.filter(w => w.id !== word.id))
    setSynonyms(s => s.filter(w => w.id !== word.id))
    setAntonyms(a => a.filter(w => w.id !== word.id))

    if (target === 'syn') setSynonyms(s => [...s, word])
    if (target === 'ant') setAntonyms(a => [...a, word])
  }

  function WordCard(word) {
    return (
      <div
        key={word.id}
        draggable
        onDragStart={e => onDragStart(e, word)}
        style={{
          padding: '10px 18px',
          background: '#FFFFFF',
          border: '1px solid #DDE5E9',
          borderRadius: 14,
          margin: 6,
          cursor: 'grab',
        }}
      >
        {word.text}
      </div>
    )
  }

  /* ---------------- SUBMIT ---------------- */
  function onSubmit(auto = false) {
    if (submitLock.current) return
    submitLock.current = true

    if (!auto && synonyms.length + antonyms.length !== 8) {
      setWarning('⚠ Drag all 8 words')
      submitLock.current = false
      return
    }

    setSubmitted(true)
    const { correct, wrong, roundScore } = calculateScore()
    const bonus = auto ? 0 : Math.round(timeLeft * BONUS_RATE * 10) / 10
    const now = new Date()
    const start = new Date(now.getTime() - (TOTAL_TIME - timeLeft) * 1000)

    navigate('/result')

    fetch(`${import.meta.env.VITE_BACKEND_URL}/api/game/result/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        game_id: crypto.randomUUID(),
        game_name: 'Sortonym',
        player_id: `TEAM_${user.team_no}`,
        start_time: start.toISOString(),
        end_time: now.toISOString(),
        duration: TOTAL_TIME - timeLeft,
        absolute_score: roundScore + bonus,
        percentage_score: `${Math.round((correct / 8) * 100)}%`,
        bonus,
        words_played: correct + wrong,
        game_session_data: {
          anchorWord,
          synonyms,
          antonyms,
          correct,
          wrong,
          roundScore,
        },
      }),
    }).catch(() => {})
  }

  if (loadingRound) return null

  return (
    <div style={{ height: "100vh", overflow: "hidden", background: "#FAFAFC" }}>
      
      {/* TOP LEFT: TEAM */}
      <div
        style={{
          position: "absolute",
          top: 16,
          left: 16,
          fontSize: 15,
          fontWeight: 700,
          fontFamily: "Inter",
        }}
      >
        Team {user?.team_no}
      </div>

      {/* TOP RIGHT: TIMER */}
      <div
        style={{
          position: "absolute",
          top: 12,
          right: 16,
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 12,
            color: "#6B7588",
            marginBottom: 4,
          }}
        >
          Time
        </div>
        <CircularTimer timeLeft={timeLeft} total={TOTAL_TIME} />
      </div>

      {/* CONTENT */}
      <div style={{ paddingTop: 80 }}>
        <h1 style={{ textAlign: "center", color: "#3377FF", marginBottom: 16 }}>
          Sortonym
        </h1>

        <div
          style={{
            maxWidth: 720,
            margin: "0 auto 24px",
            background: "#E3EDFF",
            borderRadius: 18,
            padding: 18,
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 14 }}>Anchor Word</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#3377FF" }}>
            {anchorWord}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            flexWrap: "wrap",
            marginBottom: 24,
          }}
        >
          {pool.map(w => WordCard(w))}
        </div>

        <div
          style={{
            maxWidth: 900,
            margin: "0 auto",
            display: "flex",
            gap: 24,
          }}
        >
          <div
            onDrop={e => onDrop(e, 'syn')}
            onDragOver={allowDrop}
            style={{
              flex: 1,
              minHeight: 190,
              background: '#E8F8F0',
              border: '2px dashed #06C270',
              borderRadius: 22,
              padding: 16,
              textAlign: 'center',
            }}
          >
            <h4 style={{ color: '#06C270' }}>Synonyms</h4>
            {synonyms.map(w => WordCard(w))}
          </div>

          <div
            onDrop={e => onDrop(e, 'ant')}
            onDragOver={allowDrop}
            style={{
              flex: 1,
              minHeight: 190,
              background: '#FFECEC',
              border: '2px dashed #FF3B3B',
              borderRadius: 22,
              padding: 16,
              textAlign: 'center',
            }}
          >
            <h4 style={{ color: '#FF3B3B' }}>Antonyms</h4>
            {antonyms.map(w => WordCard(w))}
          </div>
        </div>

        {warning && (
          <div style={{ textAlign: "center", color: "#FF3B3B", marginTop: 12 }}>
            {warning}
          </div>
        )}

        <div style={{ textAlign: "center", marginTop: 20 }}>
          <button
            disabled={submitted}
            onClick={() => onSubmit(false)}
            style={{
              background: "#3377FF",
              color: "#FFF",
              border: "none",
              borderRadius: 18,
              padding: "14px 56px",
              fontSize: 18,
            }}
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  )
}

export default LandingPage
