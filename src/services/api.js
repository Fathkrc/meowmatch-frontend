import axios from 'axios';

const API_BASE = 'http://localhost:8080';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});


// 1. Get a random cat for swiping
// userId hard coded as 1 for testing; adjust as needed
//todo: how can I get the userId dynamically? I NEED REGISTER/LOGIN FLOW
export const getRandomCat = () => api.get('/home/6953c96fbf0e92dc15c254a3/next'); // Example endpoint

// 2. Like a cat
export const sendLike = (catId) => api.post(`/home/6953c96fbf0e92dc15c254a3/like/${catId}`); // Example

// 3. Dislike a cat
export const sendDislike = (catId) => api.post(`/home/6953c96fbf0e92dc15c254a3/dislike/${catId}`); // Example

// 4. Get all matches
export const getMatches = () => api.get('/matches/6953c96fbf0e92dc15c254a3'); // Example

// 5. Send message to a match (triggers Ollama)
// CHECK YOUR ConversationController FOR EXACT ENDPOINT!
export const sendMessage = (newMessage) => {
  // Common patterns - CHECK SWAGGER:
  // Pattern 1: /conversations/{id}/message
  // Pattern 2: /matches/{id}/chat
  // Pattern 3: /chat/{matchId}

  return api.put(`/conversations/${newMessage.targetedProfile}`, {
    message: newMessage.messageText,
    authorId: newMessage.authorId,
    targetId: newMessage.targetedProfile
  });
};

export default api;