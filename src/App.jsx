import { useState, useRef, useEffect } from 'react';
import './App.css';

function App() {
  // 1. Application State
  const [messages, setMessages] = useState([
    { id: 1, text: "Hi there! I'm the Spur support assistant. How can I help you today?", sender: "ai" }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);

  // 2. Auto-scroll Reference
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // 3. Network Fetch Logic
  const handleSendMessage = async (e) => {
    e.preventDefault();
    const trimmedInput = inputValue.trim();
    if (!trimmedInput) return;

    // Instantly update UI with user's message
    const newUserMsg = { id: Date.now(), text: trimmedInput, sender: "user" };
    setMessages((prev) => [...prev, newUserMsg]);
    setInputValue("");
    setIsLoading(true);

    try {
      // Connect to your local Express API
      const response = await fetch('https://spur-chat-g9a5ehcfaqf9hgaz.centralindia-01.azurewebsites.net/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmedInput,
          sessionId: sessionId
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong connecting to the server.");
      }

      // Preserve the session state from the backend
      if (data.sessionId && !sessionId) {
        setSessionId(data.sessionId);
      }

      // Add AI reply to UI
      setMessages((prev) => [
        ...prev,
        { id: Date.now(), text: data.reply, sender: "ai" }
      ]);

    } catch (error) {
      console.error("Chat Error:", error);
      setMessages((prev) => [
        ...prev,
        { id: Date.now(), text: error.message, sender: "error" }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Render the UI
  return (
    <div className="chat-widget">
      <div className="chat-header">Spur AI Support</div>
      
      <div className="chat-messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`message msg-${msg.sender}`}>
            {msg.text}
          </div>
        ))}
        {/* Invisible div to anchor our auto-scroll */}
        <div ref={messagesEndRef} />
      </div>

      {isLoading && <div className="typing-indicator">Agent is typing...</div>}

      <form className="input-area" onSubmit={handleSendMessage}>
        <input
          type="text"
          className="user-input"
          placeholder="Type a message..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={isLoading}
          autoComplete="off"
        />
        <button type="submit" className="send-btn" disabled={isLoading || !inputValue.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

export default App;