# ⚽ PlayPal – Find, host and join pickup games near you

**Aim:** To design and develop PlayPal, a containerised full-stack web application on the MERN stack (MongoDB, Express.js, React, Node.js). It lets users host and discover local pickup sports games on an interactive map, find nearby games using geospatial queries, and join games with enforced player limits, with the entire application deployed as Docker containers using Docker Compose.

---

## ▶️ How to run (the only thing you need is Docker Desktop)

1. Install **Docker Desktop** from https://www.docker.com/products/docker-desktop/ and open it (wait until it says "Engine running").
2. Unzip this folder, open a terminal **inside the `playpal` folder**, and run:
   ```bash
   docker compose up --build
   ```
   The first run downloads images and installs packages, so it takes a few minutes. Later runs are fast.
3. Open **http://localhost:3000**
4. Log in with the demo account: **demo@playpal.com / demo123** (or click "Use demo account").

To stop: press `Ctrl + C`, or run `docker compose down`.
To stop **and wipe all data**: `docker compose down -v`.

> 💡 You need internet while using the app so the map tiles (OpenStreetMap) can load.

### Before the demo / viva
Sample games are created relative to today's date. To reset everything to fresh sample data (with games today, tomorrow, etc.):
```bash
docker compose exec api npm run seed
```
If the database ever has **no upcoming games**, the server also adds fresh sample games automatically when it starts.

### Put the sample games around your college
In `docker-compose.yml`, change `DEFAULT_CITY`, `DEFAULT_LAT` and `DEFAULT_LNG` (get the numbers by right-clicking your college on Google Maps), then run:
```bash
docker compose up --build -d
docker compose exec api npm run seed
```

### Sample accounts
| Email | Password |
|---|---|
| demo@playpal.com | demo123 |
| arjun@playpal.com, priya@playpal.com, rahul@playpal.com, sneha@playpal.com | password123 |

---

## 🧱 Tech stack
| Layer | Technology |
|---|---|
| **M**ongoDB | Database (users, games) with a **2dsphere** geospatial index |
| **E**xpress.js | REST API, routing, JWT auth middleware |
| **R**eact | Frontend (Vite, React Router, Context API), HTML5 + CSS |
| **N**ode.js | Backend runtime |
| Leaflet + OpenStreetMap | Free interactive maps (no API key) |
| JWT + bcryptjs | Login tokens and password hashing |
| **Docker + Docker Compose** | 3 containers: `mongo`, `api`, `client` (Nginx) |

## 🐳 Docker architecture
```
 Browser ──► http://localhost:3000
              │
      ┌───────▼────────┐     /api/*     ┌──────────────┐   mongodb://mongo:27017   ┌──────────────┐
      │ client (Nginx) │ ─────────────► │ api (Node)   │ ────────────────────────► │ mongo        │
      │ React build    │                │ Express      │                           │ MongoDB 7    │
      └────────────────┘                └──────────────┘                           └──────┬───────┘
         port 3000:80                     port 5050:5000                          volume: mongo-data
```

## ✅ CRUD operations
| | Games | Users |
|---|---|---|
| **Create** | Host a game – `POST /api/games` | Register – `POST /api/auth/register` |
| **Read** | Nearby games, details, My Games – `GET /api/games`, `/api/games/:id`, `/api/games/mine` | Profile – `GET /api/users/me` |
| **Update** | Edit game – `PUT /api/games/:id`; join/leave – `POST /api/games/:id/join`, `/leave` | Edit profile – `PUT /api/users/me` |
| **Delete** | Delete game – `DELETE /api/games/:id` | Delete account – `DELETE /api/users/me` |

Other: `POST /api/auth/login`, `GET /api/config`, `GET /api/health`.

## 📁 Project structure
```
playpal/
├── docker-compose.yml          # runs all 3 containers
├── README.md / VIVA_NOTES.md
├── server/                     # Express + MongoDB API
│   ├── Dockerfile
│   └── src/
│       ├── index.js            # app setup, middleware, error handler, DB connection
│       ├── config.js           # environment variables
│       ├── seed.js             # sample data
│       ├── models/User.js      # user schema + password hashing
│       ├── models/Game.js      # game schema + 2dsphere index
│       ├── middleware/auth.js  # JWT check
│       └── routes/             # auth.js, users.js, games.js
└── client/                     # React frontend
    ├── Dockerfile              # multi-stage: build with Node, serve with Nginx
    ├── nginx.conf              # serves React + forwards /api to the api container
    └── src/
        ├── App.jsx, main.jsx, api.js, AuthContext.jsx, utils.js, styles.css
        ├── components/         # Navbar, GameCard, MapPicker
        └── pages/              # Explore, GameDetails, GameForm, MyGames, Profile, Login, Register
```

## 🛠 Running without Docker (optional, for development)
Needs Node.js 18+ and MongoDB running locally.
```bash
cd server && npm install && npm run dev      # API on http://localhost:5000
cd client && npm install && npm run dev      # React on http://localhost:3000
```

## ❓ Troubleshooting
- **"port is already allocated"** – something else uses port 3000 or 5050. Change the left-hand number in `docker-compose.yml` (e.g. `"3001:80"`) and open that port instead.
- **Map is grey** – no internet, or OpenStreetMap is blocked on the network. Pins and the app still work.
- **"Showing the default city"** – you denied location access, or the browser didn't share it. Allow location in the browser's address bar and refresh.
- **Something looks stuck** – `docker compose down` then `docker compose up --build`.
