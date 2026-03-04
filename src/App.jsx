
// 🔥 ULTIMATE CHAT PRO MAX V2 🔥

import React, { useState, useEffect } from "react";
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  deleteDoc,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  arrayUnion,
  where,
  limit,
  serverTimestamp,
  increment
} from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export default function UltimateChat() {

  const [loggedIn, setLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);
  const [points, setPoints] = useState(0);
  const [rank, setRank] = useState("🥉 Bronze");
  const [onlineUsers, setOnlineUsers] = useState([]);

  const calculateRank = (lvl) => {
    if (lvl >= 1000) return "👑 LEGEND";
    if (lvl >= 500) return "🔥 MASTER";
    if (lvl >= 200) return "⚡ PRO";
    if (lvl >= 100) return "💎 Diamond";
    if (lvl >= 50) return "🥇 Gold";
    if (lvl >= 20) return "🥈 Silver";
    return "🥉 Bronze";
  };

  useEffect(() => { signInAnonymously(auth); }, []);

  useEffect(() => {
    if (!username) return;
    const userRef = doc(db, "users", username);
    updateDoc(userRef, { online: true }).catch(()=>{});

    const unsub = onSnapshot(collection(db, "users"), (snap) => {
      const online = snap.docs.filter(d => d.data().online).map(d => d.id);
      setOnlineUsers(online);
    });

    return () => updateDoc(userRef, { online: false }).catch(()=>{});
  }, [username]);

  useEffect(() => {
    if (!loggedIn) return;

    const q = query(
      collection(db, "messages"),
      orderBy("createdAt", "desc"),
      limit(100)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const newMessages = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMessages(newMessages.reverse());
    });

    return () => unsub();
  }, [loggedIn]);

  useEffect(() => {
    if (!username) return;
    const userRef = doc(db, "users", username);

    getDoc(userRef).then(async (snap) => {
      if (!snap.exists()) {
        await setDoc(userRef, {
          xp: 0,
          level: 1,
          points: 0,
          role: "user",
          online: true
        });
      } else {
        const data = snap.data();
        setXp(data.xp || 0);
        setLevel(data.level || 1);
        setPoints(data.points || 0);
      }
    });
  }, [username]);

  useEffect(() => {
    if (xp >= 500) {
      const lvlUp = Math.floor(xp / 500);
      setLevel(prev => prev + lvlUp);
      setXp(prev => prev % 500);
      setPoints(prev => prev + lvlUp * 50);
    }
  }, [xp]);

  useEffect(() => {
    if (!username) return;
    updateDoc(doc(db, "users", username), { xp, level, points }).catch(()=>{});
    setRank(calculateRank(level));
  }, [level, points]);

  const sendMessage = async () => {
    if (!message.trim()) return;

    const words = message.trim().split(/\s+/).length;
    setXp(prev => prev + words * 100);

    await addDoc(collection(db, "messages"), {
      text: message,
      user: username,
      avatar,
      reactions: {},
      createdAt: serverTimestamp()
    });

    setMessage("");
  };

  if (!loggedIn) {
    return (
      <div style={{display:"flex",justifyContent:"center",alignItems:"center",height:"100vh",background:"#2563eb"}}>
        <div style={{background:"white",padding:"30px",borderRadius:"20px"}}>
          <h2>Ultimate 💬 V2</h2>
          <input placeholder="Username" value={username} onChange={(e)=>setUsername(e.target.value)} />
          <input placeholder="Avatar URL" value={avatar} onChange={(e)=>setAvatar(e.target.value)} />
          <button onClick={()=>setLoggedIn(true)}>Login</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{background:"#eff6ff",minHeight:"100vh",padding:"20px"}}>
      <h1 style={{background:"#2563eb",color:"white",padding:"15px"}}>
        {rank} | Level {level} | 💰 {points}
      </h1>

      <div>🟢 Online: {onlineUsers.join(", ")}</div>

      <div style={{background:"white",padding:"15px",marginTop:"10px"}}>
        <div style={{height:"300px",overflowY:"auto"}}>
          {messages.map(msg=>(
            <div key={msg.id} style={{borderBottom:"1px solid #ddd"}}>
              <strong>{msg.user}</strong>: {msg.text}
            </div>
          ))}
        </div>

        <input
          value={message}
          onChange={(e)=>setMessage(e.target.value)}
          placeholder="Write message..."
        />
        <button onClick={sendMessage}>Send 🚀</button>
      </div>
    </div>
  );
}
