import React, { useEffect, useRef, useState } from "react";

const VoiceAssistant = ({ onVoiceQuery }) => {
  const [status, setStatus] = useState("waiting"); 
  const [heard, setHeard] = useState("");

  const wakeRef = useRef(null);
  const captureRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech Recognition not supported.");
      return;
    }

    // Wake-word recognizer
    const wake = new SpeechRecognition();
    wake.continuous = true;
    wake.interimResults = true;
    wake.lang = "en-US";

    // Capture recognizer
    const cap = new SpeechRecognition();
    cap.continuous = false;
    cap.interimResults = false;
    cap.lang = "en-US";

    wakeRef.current = wake;
    captureRef.current = cap;

    // 🔥 WAKE WORD LISTENER
    wake.onresult = (e) => {
      let text = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        text += e.results[i][0].transcript.toLowerCase();
      }

      setHeard(text);

      if (text.includes("hey assist")) {
        setStatus("active");

        // stop wake mode
        try {
          wake.stop();
        } catch (_) {}

        // start capture mode
        startCapture();
      }
    };

    wake.onerror = () => {
      setTimeout(() => {
        try {
          wake.start();
        } catch {}
      }, 300);
    };

    // 🔥 CAPTURE MODE
    const startCapture = () => {
      setStatus("capturing");

      cap.onresult = (e) => {
        const finalText = e.results[0][0].transcript.trim();
        setHeard(finalText);

        // send to parent
        onVoiceQuery(finalText);
      };

      cap.onend = () => {
        // go back to wake mode
        setStatus("waiting");
        setTimeout(() => {
          try {
            wake.start();
          } catch {}
        }, 300);
      };

      try {
        cap.start();
      } catch {}
    };

    // Initial wake listener start
    try {
      wake.start();
    } catch {}

    return () => {
      try { wake.stop(); } catch {}
      try { cap.stop(); } catch {}
    };
  }, []);

  return (
    <div style={{ fontFamily: "Inter" }}>
      <div style={{ fontWeight: "bold" }}>
        {status === "waiting" && "Waiting for 'hey assist'..."}
        {status === "active" && "Wake word detected…"}
        {status === "capturing" && "Listening… speak now"}
      </div>

      <div style={{ fontSize: 13, marginTop: 5 }}>
        {heard ? `Heard: "${heard}"` : "Heard: —"}
      </div>
    </div>
  );
};

export default VoiceAssistant;
