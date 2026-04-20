import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");

  // ✅ GAME FLOW STATE
  const [gameStarted, setGameStarted] = useState(false);

  // 🔹 Example: restore auth if you already had logic
  useEffect(() => {
    // If you already restore session here, keep it
    setStatus("ready");
  }, []);

  // 🔹 EXISTING SIGN IN (KEEP YOUR REAL LOGIC)
  const signIn = async (data) => {
    setUser(data);
    setStatus("ready");
    setGameStarted(false); // reset on login
  };

  // 🔹 EXISTING OTP SIGN IN (KEEP YOUR REAL LOGIC)
  const signInWithOtp = async (data) => {
    setUser(data);
    setStatus("ready");
    setGameStarted(false); // reset on login
  };

  const signOut = () => {
    setUser(null);
    setGameStarted(false);
    setStatus("ready");
  };

  // ✅ THIS IS THE IMPORTANT PART
  const value = {
    user,
    status,
    gameStarted,
    setGameStarted,   // ✅ NOW IT EXISTS
    signIn,
    signInWithOtp,
    signOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
