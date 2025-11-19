import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import "./ExamBot.css";
import VoiceAssistant from "./VoiceListener";

const ExamBot = () => {
  const [query, setQuery] = useState("");
  const [chat, setChat] = useState([]);
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat]);

  const onVoiceResult = (text) => {
    if (!text) return;
    setQuery(text);
  };

  const sendMessage = async (text) => {
    setChat((prev) => [...prev, { sender: "user", text }]);
    setLoading(true);

    try {
      const res = await axios.post("http://127.0.0.1:8000/get-answer", {
        query: text,
      });
      setChat((prev) => [...prev, { sender: "bot", text: res.data.answer }]);
    } catch {
      setChat((prev) => [
        ...prev,
        { sender: "bot", text: "Server error. Try again later." },
      ]);
    } finally {
      setLoading(false);
      setQuery("");
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    sendMessage(query);
  };

  const handleClear = () => {
    setChat([]);
    setQuery("");
  };

  return (
    <div className="exam-bot-container">

      <h1 className="exam-bot-title">Exam Rule Bot</h1>

      <div className="exam-bot-chatbox">
        {chat.map((msg, idx) => (
          <div key={idx} className={`chat-message ${msg.sender}`}>
            <span>{msg.text}</span>
          </div>
        ))}
        {loading && (
          <div className="chat-message bot">
            <span>Bot is typing...</span>
          </div>
        )}
        <div ref={chatEndRef}></div>
      </div>

      <form className="exam-bot-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={query}
          placeholder="Ask your question..."
          onChange={(e) => setQuery(e.target.value)}
          disabled={loading}
          className="exam-bot-input"
        />
        <button className="exam-bot-btn" disabled={loading}>
          Send
        </button>
        <button type="button" className="exam-bot-clear" onClick={handleClear}>
          Clear
        </button>
      </form>

      <VoiceAssistant onVoiceQuery={(text) => sendMessage(text)} />

    </div>
  );
};

export default ExamBot;
