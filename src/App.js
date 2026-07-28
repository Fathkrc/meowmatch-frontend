// src/App.js
import React, { useState, useEffect } from 'react';
import Swipeable from 'react-easy-swipe';
import './App.css';
import {
  getRandomCat,
  sendLike,
  sendDislike,
  getMatches,
  sendMessage,
  getCatById,
  getMyCat,
} from './services/api';
import { useAuth } from './context/AuthContext';

function App() {
  const {
    user,
    isAuthenticated,
    isInitializing,
    isSubmitting,
    authError,
    clearAuthError,
    login,
    register,
    logout,
  } = useAuth();

  const [cat, setCat] = useState(null);
  const [matches, setMatches] = useState([]);
  const [activeMatch, setActiveMatch] = useState(null);
  const [chatMessage, setChatMessage] = useState('');
  const [conversation, setConversation] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [myCat, setMyCat] = useState(null);

  useEffect(() => {
    if (!isAuthenticated && !isInitializing) {
      setCat(null);
      setMatches([]);
      setActiveMatch(null);
      setConversation([]);
      setMyCat(null);
      setError(null);
      setLoading(false);
    }
  }, [isAuthenticated, isInitializing]);

  useEffect(() => {
    if (isAuthenticated && !isInitializing) {
      fetchInitialData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, isInitializing]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      try {
        const myCatResp = await getMyCat();
        setMyCat(myCatResp.data);
      } catch {
        setMyCat(null);
      }

      await fetchRandomCat();
      await fetchMatches();
      setError(null);
    } catch (err) {
      setError('Failed to load data. Is backend running, and are you logged in?');
      console.error('Initial load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRandomCat = async () => {
    try {
      const response = await getRandomCat();
      setCat(response.data);
    } catch (err) {
      console.error('Error fetching cat:', err);
    }
  };

  const fetchMatches = async () => {
    try {
      const response = await getMatches();
      const raw = response.data || [];

      const enriched = await Promise.all(
        raw.map(async (m) => {
          try {
            const catResp = await getCatById(m.targetCatId);
            return { ...m, cat: catResp.data };
          } catch {
            return { ...m, cat: null };
          }
        })
      );

      setMatches(enriched);
    } catch (err) {
      console.error('Error fetching matches:', err);
    }
  };

  const handleSwipe = async (direction) => {
    if (!cat || !cat.id) return;

    try {
      if (direction === 'right') {
        await sendLike(cat.id);
        alert(`❤️ You liked ${cat.name}!`);

        setTimeout(async () => {
          await fetchMatches();
        }, 500);
      } else {
        await sendDislike(cat.id);
      }

      fetchRandomCat();
    } catch (err) {
      console.error('Swipe error:', err);
      alert('Swipe failed. Check console for details.');
    }
  };

  const handleSendMessage = async () => {
    if (!activeMatch || !chatMessage.trim() || !activeMatch.conversationId) return;

    try {
      const userMessage = {
        text: chatMessage,
        sender: 'You',
        timestamp: new Date().toLocaleTimeString(),
        messageText: chatMessage,
      };

      const authorId = myCat?.id;
      const targetedProfile = activeMatch?.targetCatId;

      if (!authorId || !targetedProfile) {
        alert('You need a cat profile to chat. Create one first.');
        return;
      }

      const response = await sendMessage({
        conversationId: activeMatch.conversationId,
        messageText: chatMessage,
        authorId,
        targetedProfile,
      });

      const aiReply = {
        text: response.data?.reply || response.data?.message || 'Meow!',
        sender: 'AI Cat',
        timestamp: new Date().toLocaleTimeString(),
      };

      setConversation([...conversation, userMessage, aiReply]);
      setChatMessage('');
    } catch (err) {
      console.error('Chat error:', err);
      alert('Failed to send message. Check endpoint in api.js');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  const handleAuth = async () => {
    const success =
      authMode === 'login'
        ? await login(username, password)
        : await register(username, password);

    if (success) {
      setUsername('');
      setPassword('');
      setError(null);
    }
  };

  const switchAuthMode = (mode) => {
    setAuthMode(mode);
    clearAuthError();
  };

  if (isInitializing) {
    return (
      <div className="app-loading">
        <h1>🐱 MeowMatch</h1>
        <div className="spinner"></div>
        <p>Checking session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="app">
        <header className="header">
          <h1>🐱 MeowMatch</h1>
          <p className="tagline">Sign in to start matching</p>
        </header>

        <div className="main-content" style={{ justifyContent: 'center' }}>
          <div className="matches-section" style={{ maxWidth: 420, width: '100%' }}>
            <h3>{authMode === 'login' ? 'Login' : 'Register'}</h3>
            {authError && (
              <div className="error-box">
                <p>{authError}</p>
              </div>
            )}

            <div className="chat-input" style={{ gap: 8 }}>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                disabled={isSubmitting}
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                disabled={isSubmitting}
                onKeyPress={(e) => e.key === 'Enter' && handleAuth()}
              />
              <button
                onClick={handleAuth}
                disabled={!username.trim() || !password.trim() || isSubmitting}
              >
                {isSubmitting
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Login'
                    : 'Create account'}
              </button>
            </div>

            <div className="instructions" style={{ marginTop: 12 }}>
              {authMode === 'login' ? (
                <p>
                  No account?{' '}
                  <button className="btn-like" onClick={() => switchAuthMode('register')}>
                    Register
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{' '}
                  <button className="btn-like" onClick={() => switchAuthMode('login')}>
                    Login
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="app-loading">
        <h1>🐱 MeowMatch</h1>
        <div className="spinner"></div>
        <p>Loading cat profiles...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-error">
        <h1>🐱 MeowMatch</h1>
        <div className="error-box">
          <h2>⚠️ Connection Error</h2>
          <p>{error}</p>
          <p>Please ensure:</p>
          <ul>
            <li>Spring Boot backend is running on <code>localhost:8080</code></li>
            <li>CORS is configured in your backend</li>
            <li>Check browser console (F12) for details</li>
          </ul>
          <button onClick={fetchInitialData}>Retry Connection</button>
          <button className="btn-logout" onClick={logout} style={{ marginLeft: 12 }}>
            Log out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header header-with-actions">
        <div>
          <h1>🐱 MeowMatch</h1>
          <p className="tagline">
            Find your purr-fect match{user?.username ? `, ${user.username}` : ''}!
          </p>
        </div>
        <button className="btn-logout" onClick={logout}>
          Log out
        </button>
      </header>

      <div className="main-content">
        <div className="swipe-section">
          <div className="card-container">
            {cat ? (
              <Swipeable
                onSwipeEnd={(event, direction) => handleSwipe(direction)}
                tolerance={100}
              >
                <div
                  className="cat-card"
                  style={{
                    backgroundImage: `url(${cat.imageUrl || 'https://placekitten.com/400/500'})`,
                  }}
                >
                  <div className="card-overlay">
                    <div className="cat-info">
                      <h2>{cat.name || 'Unknown Cat'}</h2>
                      <p className="age-breed">
                        {cat.age ? `${cat.age} years` : ''} • {cat.breed || 'Mixed'}
                      </p>
                      <p className="bio">{cat.bio || 'Loves naps and treats!'}</p>
                    </div>
                  </div>
                </div>
              </Swipeable>
            ) : (
              <div className="no-cat">
                <p>No cats available right now. Check back later!</p>
              </div>
            )}
          </div>

          <div className="action-buttons">
            <button className="btn-dislike" onClick={() => handleSwipe('left')}>
              👎 Pass
            </button>
            <button className="btn-like" onClick={() => handleSwipe('right')}>
              ❤️ Like
            </button>
          </div>

          <div className="instructions">
            <p>
              <strong>Swipe</strong> or use buttons • <strong>Right</strong> = Like •{' '}
              <strong>Left</strong> = Pass
            </p>
          </div>
        </div>

        <div className="sidebar">
          <div className="matches-section">
            <h3>😻 Your Matches ({matches.length})</h3>
            <div className="matches-list">
              {matches.length > 0 ? (
                matches.map((match) => (
                  <div
                    key={match.id}
                    className={`match-card ${activeMatch?.id === match.id ? 'active' : ''}`}
                    onClick={() => {
                      setActiveMatch(match);
                      setConversation(match.conversation || []);
                    }}
                  >
                    <img
                      src={match.cat?.imageUrl || 'https://placekitten.com/60/60'}
                      alt={match.cat?.name || 'Cat'}
                      className="match-avatar"
                    />
                    <div className="match-details">
                      <h4>{match.cat?.name || match.targetCatId}</h4>
                      <p className="match-lastseen">Matched!</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="no-matches">
                  <p>No matches yet</p>
                  <small>Swipe right on cats you like!</small>
                </div>
              )}
            </div>
          </div>

          {activeMatch && (
            <div className="chat-section">
              <div className="chat-header">
                <h3>💬 Chat with {activeMatch.cat?.name || 'Cat'}</h3>
                <span className="chat-status">AI-powered responses</span>
              </div>

              <div className="chat-messages">
                {conversation.length > 0 ? (
                  conversation.map((msg, index) => (
                    <div
                      key={index}
                      className={`message ${msg.sender === 'You' ? 'user' : 'ai'}`}
                    >
                      <div className="message-header">
                        <strong>{msg.sender}</strong>
                        <span className="time">{msg.timestamp}</span>
                      </div>
                      <div className="message-text">{msg.text}</div>
                    </div>
                  ))
                ) : (
                  <div className="chat-empty">
                    <p>Start a conversation! 🐾</p>
                    <p>
                      <small>Messages are answered by AI</small>
                    </p>
                  </div>
                )}
              </div>

              <div className="chat-input">
                <input
                  type="text"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={`Message ${activeMatch.cat?.name || 'cat'}...`}
                />
                <button onClick={handleSendMessage} disabled={!chatMessage.trim()}>
                  Send
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
