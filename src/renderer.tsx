import React, {useState} from "react";
import ReactDOM from "react-dom/client";

const App = () => {
  const [token, setToken] = useState<string | null>(null);

  const handleLogin = async () => {
    const t = await (window as any).electronAPI.spotifyLogin();
    setToken(t);
  }
  return (
    <div>
      <h1>Retro Player 🎵</h1>
      {token ? <p>✅ Logged in! Token received.</p> : <button onClick={handleLogin}>Login with Spotify</button>}
    </div>

  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />);