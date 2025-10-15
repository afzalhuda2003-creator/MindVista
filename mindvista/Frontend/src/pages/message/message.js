import { useNavigate } from "react-router-dom";
import { Logo } from "../../svgs/logoSVG";
import styles from "./message.module.css";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import Markdown from "react-markdown";
import LoginContext from "../../context/context";
import { LuLogIn, LuLogOut } from "react-icons/lu";
import Chat from "./Chat";
import { LuMic, LuMicOff } from "react-icons/lu";


function LoaderRipple() {
  return (
    <div className={styles["lds-ripple"]}>
      <div></div>
      <div></div>
    </div>
  );
}

function Message() {
  const [chatId, setChatId] = useState(null);
  const navigate = useNavigate();
  const { logout, loggedIn, user, fetchUser } = useContext(LoginContext);
  const mainRef = useRef();
  const [chat, setChat] = useState([]);
  const [chatState, setChatState] = useState("busy");
  const [chatInit, setChatInit] = useState(false);
  const [message, setMessage] = useState("");
  let ws = useRef(null);
  const recognitionRef = useRef(null);
  const [isListening, setIsListening] = useState(false);
  const inputRef = useRef();

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setMessage(transcript);
      inputRef.current?.focus();
    };

    recognition.onend = () => {
      setIsListening(false);

    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
    };

    recognitionRef.current = recognition;
  }, []);


  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };


  useEffect(() => {
    if (mainRef.current) {
      const container = mainRef.current;
      container.scrollTop = container.scrollHeight;
    }
  }, [chat]);
  useEffect(() => {
    async function fetchData() {
      try {
        const data = await axios.get(process.env.REACT_APP_API_LINK + "/chat", {
          withCredentials: true,
        });
        setChatId(data.data.chatId);
        console.log(data);
      } catch (error) {
        console.log("Error Fetching Data");
      }
    }
    fetchData();
  }, []);
  useEffect(() => {
    if (chatId !== null) {
      //make a websocket connection here
      let wss = new WebSocket(`ws://localhost:8802?id=${chatId}`);
      wss.addEventListener("open", () => {
        console.log("Websocket connected");
        ws.current.send(JSON.stringify({ type: "client:connected" }));
        ws.current.send(JSON.stringify({ type: "client:chathist" }));
      });
      wss.addEventListener("message", (event) => {
        // console.log(event.data);
        const data = JSON.parse(event.data);

        if (data?.type === "server:chathist") {
          // console.log(data.data);
          const histdata = data?.data;
          if (!histdata) return;

          for (let conv of histdata) {
            if (conv.prompt) {
              setChat((prevchat) => [
                ...prevchat,
                { message: conv.prompt, own: true },
              ]);
            }
            if (conv.response) {
              setChat((prevchat) => [
                ...prevchat,
                { message: conv.response, own: false },
              ]);
            }
          }

          setChatState("idle");
          setChatInit(true);
          // promptBut.disabled = false;
        } else if (data?.type === "server:response:start") {
          // setChat((prevchat) => [
          //   ...prevchat,
          //   { message: "", own: false, isLoading: true },
          // ]);
        } else if (data?.type === "server:response:chunk") {
          setChat((prevchat) => {
            // prevchat.at(-1).message += data.chunk;
            // console.log("!!!", prevchat);
            // console.log("!!!", prevchat.slice(-1));
            return [
              ...prevchat.slice(0, -1),
              {
                message: `${prevchat.at(prevchat.length - 1).message}${data.chunk
                  }`,
                own: false,
                isLoading: true,
              },
            ];
          });
          // console.log("@text", data.chunk);
        } else if (data?.type === "server:response:end") {
          // response = "";
          // promptBut.disabled = false;
          setChat((prevchat) => {
            return [
              ...prevchat.slice(0, -1),
              {
                message: prevchat.at(prevchat.length - 1).message,
                own: false,
                isLoading: false,
              },
            ];
          });
          setChatState("idle");
        }
      });
      ws.current = wss;
    }
  }, [chatId]);

  const handleClick = () => {
    setChat((prevchat) => [...prevchat, { message, own: true }]);
    console.log(message);
  
    const systemPrompt = "You are a friendly AI assistant designed exclusively to help with mental health-related issues such as anxiety, stress, depression, emotional well-being, and self-care. If a user asks something unrelated to mental health, politely respond with: I'm sorry, I can only help with mental health-related issues. If a user expresses strong emotions, respond with empathy and care. If a user is abusive, remain calm and encourage respectful communication while setting boundaries. Use a warm and supportive tone, and feel free to use emojis where appropriate to make responses more engaging and human-like. Always prioritize kindness, understanding, and emotional support.";

ws.current?.send(
  JSON.stringify({
    type: "client:prompt",
    prompt: `${systemPrompt}\nUser: ${message}`,
  })
);

    setMessage("");
    setChatState("busy");
    setChat((prevchat) => [
      ...prevchat,
      { message: "", own: false, isLoading: true },
    ]);
  };

  const logoutUser = async () => {
    try {
      const { data } = await axios.get(
        process.env.REACT_APP_API_LINK + "/logout",
        {
          withCredentials: true,
        }
      );
      console.log(data);
      if (data?.msg === "loggedout") {
        logout();
      }
    } catch (error) {
      console.log("Err in logout");
    }
  };

  return (
    <div className={styles.messageContainer}>
      <header>
        <div className={styles.logoContainer} onClick={() => {
          navigate('/')
        }}>
          <Logo />
          <div className={styles.headerText}>
            <h4>AI Driven Mental Health Support</h4>
            <h6>A mental health chat assistance</h6>
          </div>
        </div>

        <div className="flex flex-row gap-4">
          <button
            onClick={() => {
              if (!loggedIn) navigate("/login");
              else {
                navigate("/analysis");
              }
            }}
          >
            Analyse
          </button>

          <div
            className="w-10 cursor-pointer h-10 rounded-full"
            onClick={() => {
              if (!loggedIn) navigate("/login");
              else {
                navigate('/profile')
              }
            }}
          >

            <img src={user && user?.profilePic ? user?.profilePic : '/user.png'} className="w-full h-full object-cover rounded-full" alt="profile" />

          </div>
        </div>
      </header>
      <main
        ref={mainRef}
        style={
          !chatInit || chat.length === 0
            ? {
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }
            : {}
        }
      >
        {!chatInit && (
          <div className={styles.loadingChatInit}>
            <LoaderRipple />
          </div>
        )}
        {chatInit && chat.length === 0 && (
          <div className={styles.emptyChat}>
            No Previous Chat History!
            <br />
            Chat with me now.
          </div>
        )}
        {chatInit &&
          chat &&
          chat.map((x, i) => {
            return (
              <Chat
                text={x.message}
                own={x.own}
                key={i}
                isLoading={x.isLoading ? true : false}
              />
            );
          })}
      </main>
      <footer>
        <form
          onSubmit={(e) => {
            e.preventDefault();
          }}
        >
          <input
            type="text"
            value={message}
            ref={inputRef}
            onChange={(e) => setMessage(e.target.value)}
          />
          <button
            type="button"
            onClick={startListening}
            className={`${styles.micButton} ${isListening ? styles.listening : ""}`}
            title="Speak your message"
          >
            <LuMic size={22} />
          </button>



          <button
            type="submit"
            onClick={() => {
              handleClick();
            }}
            disabled={chatState === "busy" ? true : false}
          >
            <span className="material-symbols-outlined">send</span>
          </button>
        </form>
      </footer>
    </div>
  );
}

export default Message;
