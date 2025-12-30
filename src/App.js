// src/App.js
import React, { useState, useEffect } from 'react';
import Swipeable from 'react-easy-swipe';
import './App.css';
import { getRandomCat, sendLike, sendDislike, getMatches, sendMessage } from './services/api';

function App() {
  // State variables
  const [cat, setCat] = useState(null);// userCat id is furkir hardcoded in api.js
  const [matches, setMatches] = useState([]);
  const [activeMatch, setActiveMatch] = useState(null);
  const [chatMessage, setChatMessage] = useState('');
  const [conversation, setConversation] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load initial data
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      await fetchRandomCat();
      await fetchMatches();
      setError(null);
    } catch (err) {
      setError('Failed to load data. Is backend running on localhost:8080?');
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
      setMatches(response.data || []);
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
      
      // Immediately check if this created a match
      setTimeout(async () => {
        await fetchMatches(); // Refresh matches list
      }, 500);
      
    } else {
      await sendDislike(cat.id);
    }
    
    fetchRandomCat(); // Load next cat
  } catch (err) {
    console.error('Swipe error:', err);
    alert('Swipe failed. Check console for details.');
  }
};
const getCatImage = (imageUrl, catId) => {
  // Use provided image, or fallback to placeholder
  return imageUrl || `https://placekitten.com/400/500?image=${catId}`;
};
  const handleSendMessage = async () => {
    if (!activeMatch || !chatMessage.trim() || !activeMatch.id) return;
    
    try {
      // Send message - this triggers Ollama AI
      
      // Add user message
      const newMessage = { 
          messageText: chatMessage,
          authorId: `6953c96fbf0e92dc15c254a3`, // Adjust as furkir
          targetedProfile: `${activeMatch.id}`
      };
            const response = await sendMessage(newMessage,matches);

      // Add AI response (adjust based on your API response structure)
      const aiReply = { 
        text: response.data.reply || response.data.message || 'Meow!',
        sender: 'AI Cat',
        targetedProfile: 'furkir'
      };
      
      setConversation([...conversation, newMessage, aiReply]);
      setChatMessage('');
    } catch (err) {
      console.error('Chat error:', err);
      alert('Failed to send message. Check endpoint in api.js');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage(cat);
    }
  };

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
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <h1>🐱 MeowMatch</h1>
        <p className="tagline">Find your purr-fect match!</p>
      </header>

      <div className="main-content">
        {/* Left: Swiping Area */}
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
                    backgroundImage: `url(${cat.imageUrl || 'https://placekitten.com/400/500'})` 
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
            <button 
              className="btn-dislike"
              onClick={() => handleSwipe('left')}
            >
              👎 Pass
            </button>
            <button 
              className="btn-like"
              onClick={() => handleSwipe('right')}
            >
              ❤️ Like
            </button>
          </div>

          <div className="instructions">
            <p><strong>Swipe</strong> or use buttons • <strong>Right</strong> = Like • <strong>Left</strong> = Pass</p>
          </div>
        </div>

        {/* Right: Matches & Chat */}
        <div className="sidebar">
          {/* Matches List */}
          <div className="matches-section">
            <h3>😻 Your Matches ({matches.length})</h3>
            <div className="matches-list">
              {matches.length > 0 ? (
                matches.map(match => (
                  <div 
                    key={match.id}
                    className={`match-card ${activeMatch?.id === match.id ? 'active' : ''}`}
                    onClick={() => {
                      setActiveMatch(match);
                      setConversation(match.conversation || []);
                    }}
                  >
                    <img 
                      src={match.imageUrl || 'https://placekitten.com/60/60'} 
                      alt={match.name}
                      className="match-avatar"
                    />
                    <div className="match-details">
                      <h4>{match.name}</h4>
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

          {/* Chat Section */}
          {activeMatch && (
            <div className="chat-section">
              <div className="chat-header">
                <h3>💬 Chat with {activeMatch.name}</h3>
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
                    <p>Start a conversation with {activeMatch.name}! 🐾</p>
                    <p><small>Messages are answered by AI</small></p>
                  </div>
                )}
              </div>

              <div className="chat-input">
                <input
                  type="text"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={`Message ${activeMatch.name}...`}
                />
                <button 
                  onClick={handleSendMessage}
                  disabled={!chatMessage.trim()}
                >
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