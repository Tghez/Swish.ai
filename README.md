# 🏀 Swish.AI — AI Basketball Shooting Coach for Kids

<div align="center">

![Swish.AI Banner](https://img.shields.io/badge/Swish.AI-Basketball%20Coach-orange?style=for-the-badge&logo=basketball&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Claude AI](https://img.shields.io/badge/Claude%20AI-Sonnet%204.5-8B5CF6?style=for-the-badge&logo=anthropic&logoColor=white)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Pose%20Detection-4285F4?style=for-the-badge&logo=google&logoColor=white)

**Real-time AI coaching that watches your shot, scores your form, and gives you instant tips — just like having a pro coach in your pocket.**

[Features](#-features) • [How It Works](#-how-it-works) • [Tech Stack](#-tech-stack) • [Getting Started](#-getting-started) • [Architecture](#-architecture)

</div>

---

## 🎯 What Is Swish.AI?

Swish.AI is an **AI-powered basketball shooting coach** built specifically for **kids aged 8–14** who want to level up their shooting game. Using your device's camera, it detects your pose in real time, analyzes your shooting mechanics frame by frame, and instantly tells you what you did great and what to fix — all in a fun, encouraging voice.

No gym membership. No personal trainer. Just pick up a ball, open your browser, and start improving.

---

## ✨ Features

| Feature | Description |
|---|---|
| 📸 **Live Pose Detection** | Tracks 33 body landmarks in real time using MediaPipe |
| 🎯 **Auto Shot Detection** | Automatically recognizes when you're shooting — no button needed |
| 🤖 **AI Coaching Feedback** | Claude AI analyzes your form and gives personalized tips |
| 📊 **Shot Scoring** | Every shot gets a score from 1–100 based on your mechanics |
| 🔊 **Voice Feedback** | Coaching tips are read aloud so you stay focused on the court |
| 📈 **Session Tracking** | Tracks all your shots in a session so you can see your progress |
| 💬 **Kid-Friendly Tone** | Positive reinforcement first, corrections second — always encouraging |

---

## 🏀 How It Works

```
┌─────────────────────────────────────────────────────────┐
│                    YOUR BROWSER                          │
│                                                         │
│  📷 Camera Feed                                         │
│       ↓                                                 │
│  🦴 MediaPipe Pose Detection                            │
│       ↓                                                 │
│  📐 Angle Calculations (elbow, shoulder, knee...)       │
│       ↓                                                 │
│  🎯 Shot Detector State Machine                         │
│  IDLE → PRIMED → RECORDING → ANALYZING → SPEAKING       │
└─────────────────────────┬───────────────────────────────┘
                          │  POST /analyze (shot angles)
                          ↓
┌─────────────────────────────────────────────────────────┐
│                   FASTAPI BACKEND                        │
│                                                         │
│  📥 Receive shot angles (5 metrics × 4 frames)         │
│       ↓                                                 │
│  🧠 LangGraph Coaching Workflow                         │
│     1. prepare_messages  → build prompts                │
│     2. call_coach        → invoke Claude Sonnet 4.5     │
│     3. parse_response    → extract structured feedback  │
│       ↓                                                 │
│  📤 Return: score, focus tip, positives, correction     │
└─────────────────────────────────────────────────────────┘
```

### Body Metrics Analyzed on Every Shot

| Metric | What It Measures | Ideal Value |
|---|---|---|
| `elbow_angle` | Elbow position at release | ~160° |
| `shoulder_elevation` | Shoulder height during shot | ~90° |
| `knee_bend` | Leg drive and power | ~140° |
| `wrist_follow_through` | Follow-through completeness | >0.9 ratio |
| `body_lean` | Forward lean for balance | 5–10° forward |

---

## 🛠️ Tech Stack

### Frontend
- **React 19** + **TypeScript** — modern, type-safe UI
- **Vite** — lightning-fast dev server and builds
- **MediaPipe Pose** — real-time human pose estimation
- **Web Speech API** — browser-native text-to-speech for coaching tips

### Backend
- **FastAPI** — async Python API framework
- **Claude Sonnet 4.5** (Anthropic) — the AI brain behind coaching feedback
- **LangGraph** — agentic workflow orchestration for the coaching pipeline
- **Pydantic** — data validation and serialization

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.10+
- An **Anthropic API key** ([get one here](https://console.anthropic.com))
- A device with a webcam

### 1. Clone the repository

```bash
git clone https://github.com/Tghez/Swish.ai.git
cd Swish.ai
```

### 2. Set up the backend

```bash
cd backend

# Create a virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
```

### 3. Set up the frontend

```bash
cd frontend

# Install dependencies
npm install
```

### 4. Run the app

**Terminal 1 — Backend:**
```bash
cd backend
uvicorn main:app --reload --port 8000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

Then open **http://localhost:5173** in your browser.

---

## 🎮 How to Use

1. **Allow camera access** when your browser asks
2. **Stand back** so your full body is visible — at least 6–8 feet from the camera
3. **Pick up your ball** and get into shooting position — the AI will detect your stance automatically
4. **Take your shot** — Swish.AI will score it and give you coaching tips out loud
5. **Repeat and improve** — track your progress across the session

> **Tip for kids:** Make sure the room is well lit and you have enough space behind you. The camera works best when your whole body from head to toe is in the frame.

---

## 🏗️ Architecture

```
swish-ai/
├── frontend/                    # React + TypeScript app
│   └── src/
│       ├── components/          # UI components
│       │   ├── CameraView.tsx   # Live video + pose skeleton overlay
│       │   ├── FeedbackPanel.tsx # Score + coaching tips display
│       │   ├── SessionProgress.tsx # Shot counter
│       │   └── AnalyzeButton.tsx
│       ├── hooks/
│       │   ├── useMediaPipe.ts  # Pose detection + canvas drawing
│       │   ├── useShotDetector.ts # 6-state shot lifecycle machine
│       │   ├── usePoseAngles.ts # Biomechanical angle calculations
│       │   └── useSpeech.ts     # Text-to-speech coaching
│       ├── api/
│       │   └── client.ts        # HTTP client to backend
│       └── types/               # TypeScript interfaces
│
└── backend/                     # FastAPI Python server
    ├── main.py                  # App entry point + CORS config
    ├── coaching_graph.py        # LangGraph 3-node AI workflow
    ├── routers/
    │   ├── analyze.py           # POST /analyze — shot analysis endpoint
    │   └── session.py           # Session management endpoints
    ├── schemas/models.py        # Request/response Pydantic models
    └── prompts/coach.py         # AI prompt engineering
```

---

## 🌟 For Parents & Coaches

Swish.AI is designed to be a **safe, encouraging, and fun** training companion for young players:

- **No accounts required** — just open the browser and play
- **Positive-first feedback** — every session starts with what the kid did right
- **Encouraging language** — corrections are always framed constructively
- **Age-appropriate** — simple language, fun tone, clear instructions
- **Privacy-conscious** — video stays in your browser; only body angle data is sent to the server

---

## 🤝 Contributing

Contributions are welcome! If you have ideas for making the coaching feedback more helpful for kids, improving pose detection, or adding new features, feel free to open an issue or submit a pull request.

---

## 📄 License

This project is open source. Feel free to use, modify, and share it.

---

<div align="center">

**Built with ❤️ for the next generation of ballers.**

*Shoot. Learn. Swish.*

</div>
