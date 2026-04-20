import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

export default function Welcome() {
  const navigate = useNavigate();
  const { setGameStarted } = useAuth(); // ✅ backend untouched
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(true);
  }, []);

  const handleStartGame = () => {
    setGameStarted(true); // ✅ backend untouched
    navigate("/landing"); // ✅ route untouched
  };

  return (
    <>
      <style>
        {`
        body {
          margin: 0;
          background: #FAFAFC;
          font-family: Inter, sans-serif;
        }

        .welcome-bg {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .welcome-card {
          width: 560px;
          background: #FFFFFF;
          border-radius: 24px;
          padding: 48px;
          box-shadow: 0px 12px 40px rgba(0,0,0,0.08);
          text-align: center;
          opacity: ${visible ? 1 : 0};
          transform: translateY(${visible ? "0px" : "12px"});
          transition: all 400ms ease;
        }

        .title {
          font-size: 44px;
          font-weight: 700;
          color: #3377FF;
          margin-bottom: 12px;
        }

        .subtitle {
          font-size: 18px;
          color: #3A3A3C;
          margin-bottom: 32px;
        }

        .rules-box {
          background: #E3EDFF;
          border-radius: 16px;
          padding: 24px;
          text-align: left;
          margin-bottom: 40px;
        }

        .rules-title {
          font-size: 20px;
          font-weight: 700;
          color: #3377FF;
          margin-bottom: 16px;
        }

        .rules-list {
          list-style: none;
          padding: 0;
          margin: 0;
          font-size: 16px;
          color: #3A3A3C;
          line-height: 1.7;
        }

        .rules-list li {
          margin-bottom: 10px;
        }

        .green {
          color: #06C270;
          font-weight: 600;
        }

        .red {
          color: #FF3B3B;
          font-weight: 600;
        }

        .start-btn {
          background: #3377FF;
          color: #FFFFFF;
          border: none;
          border-radius: 40px;
          padding: 16px 48px;
          font-size: 18px;
          font-weight: 600;
          cursor: pointer;
          transition: background 200ms ease;
        }

        .start-btn:hover {
          background: #2659BF;
        }
        `}
      </style>

      <div className="welcome-bg">
        <div className="welcome-card">
          <div className="title">SORTONYM</div>

          <div className="subtitle">
            Sort synonyms and antonyms before time runs out
          </div>

          <div className="rules-box">
            <div className="rules-title">Game Rules</div>
            <ul className="rules-list">
              <li>• You will be given one anchor word</li>
              <li>• 8 words will be displayed</li>
              <li>• 4 are synonyms and 4 are antonyms</li>
              <li className="green">• Drag synonyms to the green box</li>
              <li className="red">• Drag antonyms to the red box</li>
              <li className="green">• Score more by finishing faster</li>
            </ul>
          </div>

          <button className="start-btn" onClick={handleStartGame}>
            START GAME
          </button>
        </div>
      </div>
    </>
  );
}
