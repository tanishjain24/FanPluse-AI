# 🏏 FanPulse AI

### Beyond the Scoreboard — A Smarter Way to Experience Cricket

FanPulse AI is an AI-powered cricket companion designed to help sports fans discover exciting matches, understand match situations, evaluate player performances, and uncover contributions that often go unnoticed.

Built as part of the **Dream11 Assignment Round**, FanPulse AI combines fan opinions with AI-powered cricket analysis to create a more interactive and engaging matchday experience.

---
## 🚀 Live Demo

[Experience FanPulse AI](https://fan-pluse-ai-omega.vercel.app)

## 🎯 Problem Statement

With multiple cricket matches happening simultaneously, fans often struggle to decide which match is worth watching.

Traditional scoreboards provide statistics but do not always explain the importance of individual performances, match situations, or potential turning points.

FanPulse AI addresses three key problems:

- Difficulty in choosing the most exciting match to watch.
- Lack of contextual understanding beyond traditional scorecards.
- Overlooked player contributions and subjective performance evaluations.

---

## 💡 Our Solution

FanPulse AI brings match discovery, contextual cricket analysis, and interactive player ratings together in a single platform.

Instead of simply displaying scores, it helps fans understand **what is happening, why it matters, and what they should watch next.**

---

## ✨ Key Features

### 🔥 1. MatchSwitch AI

- Explore seven simulated T20 cricket matches.
- Discover international, domestic, and league cricket fixtures.
- View dynamic excitement scores.
- Receive AI-powered recommendations on which match to watch immediately.
- Identify matches that could become exciting later.

### 🧠 2. AI Match Intelligence

- Generate contextual match summaries.
- Understand the current match situation.
- View key player performances.
- Explore potential tactical battles.
- Identify important moments to watch next.
- View required run rate, remaining balls, and runs needed.

### ⭐ 3. Fan vs AI Player Ratings

- Explore the complete Playing XI of both teams.
- Rate individual player performances on a scale of 0–10.
- Compare personal ratings with AI-generated performance evaluations.
- Understand the reasoning behind AI ratings.
- Evaluate performances during and after a match.

### 🏆 4. Unsung Hero Discovery

- Discover impactful player contributions that may receive less attention.
- Look beyond conventional batting and bowling statistics.
- Explore differences between fan opinions and AI assessments.

### ⏱️ 5. Interactive Match Simulation

- Experience five different stages of match progression.
- Observe changing scores and match situations.
- Generate updated AI insights as matches progress.
- Explore ongoing and completed match scenarios.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Interactive frontend |
| JavaScript | Frontend functionality |
| HTML5 & CSS3 | Responsive user interface |
| Python | Backend programming |
| Flask | REST API development |
| MySQL | Persistent database storage |
| MySQL Connector | Python–database connectivity |
| Google Gemini API | AI-powered analysis and recommendations |
| JSON | Simulated cricket match data |
| Git & GitHub | Version control |

---

## 🏗️ System Architecture

```text
                 User
                   |
                   v
          React.js Frontend
                   |
                REST API
                   |
                   v
            Flask Backend
                   |
       +-----------+-----------+
       |           |           |
       v           v           v
     MySQL      Gemini API   Match Data
    Database                 (JSON)
```

The React frontend communicates with the Flask backend through REST APIs. Flask handles match information, excitement calculations, player ratings, and AI requests.

MySQL stores player ratings and cached AI analysis, while the Gemini API generates contextual cricket insights.

---

## 🤖 How AI Is Used

FanPulse AI uses Google's Gemini API to analyze structured cricket match statistics and generate meaningful insights.

The AI receives match information such as:

- Current score and wickets
- Target score
- Remaining overs
- Individual player statistics
- Current match stage

Based on this information, Gemini generates match recommendations, performance evaluations, contextual summaries, and potential tactical insights.

AI-generated ratings are estimates based on the supplied match context rather than predictions from a separately trained machine learning model.

AI responses are cached in the database to reduce repeated API requests.

---

## 📂 Project Structure

```text
FanPulse-AI/
│
├── backend/
│   ├── app.py
│   ├── ai_service.py
│   ├── database.py
│   ├── matches.json
│   ├── requirements.txt
│   └── tests/
│       └── test_recommendations.py
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── package-lock.json
│
├── database.sql
├── upgrade_v2.sql
├── .gitignore
└── README.md
```

---

## 🚀 Local Installation

### Prerequisites

- Python
- Node.js and npm
- MySQL Server
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/tanishjain24/FanPluse-AI.git
cd FanPluse-AI
```

### 2. Configure the Database

Open MySQL Workbench and execute `database.sql` to create a fresh database and initialize the required tables.

For an existing V1 installation, back up the database and execute `upgrade_v2.sql` instead.

### 3. Configure Environment Variables

Create a `.env` file inside the backend directory.

Configure the MySQL connection credentials, Gemini API key, model configuration, and allowed frontend origin according to the backend configuration.

Create a `.env` file inside the frontend directory:

```env
VITE_API_URL=http://127.0.0.1:5000
```

Never commit environment files containing credentials to GitHub.

### 4. Start the Backend

```bash
cd backend
python -m pip install -r requirements.txt
python app.py
```

Backend URL:

```text
http://127.0.0.1:5000
```

### 5. Start the Frontend

Open a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the URL displayed by Vite in your browser.

---

## ☁️ Deployment

The application is designed to be deployed using:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Hosted MySQL-compatible database |
| AI Integration | Google Gemini API |
| Source Code | GitHub |

### Frontend Configuration

- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`

### Backend Configuration

- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn app:app`

Production environment variables must be configured with the hosted database credentials, Gemini API key, backend URL, and frontend origin.

---

## 🔮 Future Enhancements

- Real-time cricket score API integration.
- Verified historical player head-to-head statistics.
- Personalized match recommendations.
- Community-based player rating leaderboards.
- Real-time notifications for important match events.
- Support for additional sports.

---

## ⚠️ Data Transparency

FanPulse AI is currently a functional prototype using seven fictional T20 fixtures and 154 player squad slots.

- Match snapshots are simulated and are not official live scorecards.
- AI tactical matchups are hypothetical.
- Historical head-to-head statistics have not been integrated.
- AI-generated forecasts and ratings are contextual estimates.
- Browser-based fan identities are anonymous and do not provide secure authentication.

The prototype demonstrates how AI can enhance the live sports viewing experience without depending on a paid live cricket data subscription.

Future historical data integration may use publicly available ball-by-ball datasets from [Cricsheet](https://cricsheet.org/downloads/).

---

## 👨‍💻 Developer

**Tanish Jain**

B.Tech — Information Technology  
D.J. Sanghvi College of Engineering

GitHub: [tanishjain24](https://github.com/tanishjain24)

---

### Built for fans who want more than just the score. 🏏
