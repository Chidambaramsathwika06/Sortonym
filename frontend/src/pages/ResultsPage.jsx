import React, { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../auth/AuthContext.jsx"

/* ------------------ Animated Circular Score ------------------ */
const AnimatedCircle = ({ value, max = 80 }) => {
  const radius = 70
  const circumference = 2 * Math.PI * radius
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    setProgress(0)
    requestAnimationFrame(() => setProgress(value))
  }, [value])

  const offset =
    circumference * (1 - Math.min(progress / max, 1))

  return (
    <svg width="180" height="180">
      <circle
        cx="90"
        cy="90"
        r={radius}
        stroke="#E3EDFF"
        strokeWidth="10"
        fill="none"
      />
      <circle
        cx="90"
        cy="90"
        r={radius}
        stroke="#3377FF"
        strokeWidth="10"
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.9s ease" }}
      />
      <text
        x="90"
        y="100"
        textAnchor="middle"
        fontSize="28"
        fontFamily="Inter"
        fill="#3377FF"
        fontWeight="700"
      >
        {progress}
      </text>
    </svg>
  )
}

/* ------------------ Results Page ------------------ */
export default function ResultsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [result, setResult] = useState(null)
  const [totalScore, setTotalScore] = useState(
    Number(localStorage.getItem("totalScore") || 0)
  )

  useEffect(() => {
    if (!user?.team_no) return

    async function loadResult() {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/api/game/result/latest/TEAM_${user.team_no}`
      )
      const data = await res.json()
      setResult(data)

      const sessionData =
        typeof data.game_session_data === "string"
          ? JSON.parse(data.game_session_data)
          : data.game_session_data || {}

      const roundScore = Number(sessionData.roundScore || 0)
      const lastAdded = Number(localStorage.getItem("lastRoundScore") || 0)

      if (lastAdded !== roundScore) {
        const newTotal = totalScore + roundScore
        localStorage.setItem("totalScore", newTotal)
        localStorage.setItem("lastRoundScore", roundScore)
        setTotalScore(newTotal)
      }
    }

    loadResult()
  }, [user?.team_no])

  if (!result) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#FAFAFC",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <h3 style={{ fontFamily: "Inter", color: "#6B7588" }}>
          Loading results…
        </h3>
      </div>
    )
  }

  const sessionData =
    typeof result.game_session_data === "string"
      ? JSON.parse(result.game_session_data)
      : result.game_session_data || {}

  const synCorrect =
    sessionData?.synonyms?.filter(w => w.type === "syn").length || 0

  const antCorrect =
    sessionData?.antonyms?.filter(w => w.type === "ant").length || 0

  const correctTotal = synCorrect + antCorrect
  const accuracy = Math.round((correctTotal / 8) * 100)

  const durationSeconds = Number(result.duration || 0)
  const minutes = Math.floor(durationSeconds / 60)
  const seconds = durationSeconds % 60
  const formattedDuration =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`

  const roundScore = Number(sessionData.roundScore || 0)

  return (
    <div style={{ minHeight: "100vh", background: "#FAFAFC", padding: 24 }}>
      <div style={{ maxWidth: 420, margin: "0 auto", textAlign: "center" }}>

        <h1 style={{ fontFamily: "Inter", color: "#3377FF", marginBottom: 4 }}>
          Sortonym
        </h1>
        <div style={{ color: "#6B7588", fontSize: 14 }}>
          Round Result
        </div>

        <div style={{ marginTop: 24 }}>
          <AnimatedCircle value={roundScore} />
        </div>

        <div style={{ marginTop: 12, color: "#6B7588", fontSize: 14 }}>
          Accuracy: <strong>{accuracy}%</strong>
        </div>

        <div
          style={{
            height: 1,
            background: "#E3EDFF",
            margin: "32px 0",
          }}
        />

        <div
          style={{
            background: "#E3EDFF",
            borderRadius: 16,
            padding: 16,
            marginBottom: 24,
            textAlign: "left",
            fontFamily: "Mulish",
          }}
        >
          <div style={{ fontSize: 13, color: "#6B7588" }}>
            Round Summary
          </div>
          <div style={{ marginTop: 8 }}>
            <strong>Anchor Word:</strong> {sessionData.anchorWord}
          </div>
          <div>
            <strong>Time Taken:</strong> {formattedDuration}
          </div>
          <div>
            <strong>Correct:</strong> {correctTotal} / 8
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 16,
          }}
        >
          <StatCard label="Total Score" value={totalScore} />
          <StatCard label="Duration" value={formattedDuration} />
          <StatCard label="Synonyms" value={`${synCorrect} / 4`} />
          <StatCard label="Antonyms" value={`${antCorrect} / 4`} />
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 32,
          }}
        >
          <ActionBtn
            icon="bi-arrow-repeat"
            label="Play Again"
            onClick={() => navigate("/landing")}
          />
          <ActionBtn
            icon="bi-box-arrow-right"
            label="Exit"
            onClick={() => navigate("/")}
          />
          <ActionBtn
            icon="bi-share"
            label="Share"
            onClick={() => {}}
          />
        </div>
      </div>
    </div>
  )
}

/* ------------------ Small Components ------------------ */
const StatCard = ({ label, value }) => (
  <div
    style={{
      background: "#E3EDFF",
      borderRadius: 16,
      padding: 16,
      fontFamily: "Mulish",
    }}
  >
    <div style={{ fontSize: 13, color: "#6B7588" }}>{label}</div>
    <div style={{ fontSize: 20, fontWeight: 700, color: "#3377FF" }}>
      {value}
    </div>
  </div>
)

const ActionBtn = ({ icon, label, onClick }) => (
  <button
    onClick={onClick}
    style={{
      background: "#E3EDFF",
      border: "none",
      borderRadius: 14,
      padding: "10px 14px",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 6,
      fontFamily: "Mulish",
      cursor: "pointer",
    }}
  >
    <i className={`bi ${icon}`} />
    <span>{label}</span>
  </button>
)
