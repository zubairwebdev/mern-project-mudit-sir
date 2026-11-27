# ByteLeep local demo

## Requirements

- Node.js 20 or newer and npm
- MongoDB access configured in `backend/.env` as `MONGODB_URI`
- A valid `JWT_SECRET` in `backend/.env`
- Optional: `GEMINI_API_KEY` for the Gemini feature

The compiler also needs local language tools: JDK, GCC/G++, Python, PHP, Go, Swift, and Rust. On this Windows presentation machine these are installed. Swift and Rust need the Visual Studio C++ linker and Windows SDK; allow that installation to finish before testing them.

Redis is not required. The API reads and writes application data directly through MongoDB.

## Install dependencies (first run)

Open PowerShell in this project folder and run:

```powershell
cd "D:\mern stack using micro services\ByteLeep\backend"
npm install

cd "D:\mern stack using micro services\ByteLeep\client"
npm install

cd "D:\mern stack using micro services\ByteLeep\admin"
npm install
```

## Start the project

Keep three PowerShell windows open, each in the project folder. Start one service in each window:

```powershell
# Window 1: API
cd "D:\mern stack using micro services\ByteLeep\backend"
npm run dev
```

```powershell
# Window 2: student website
cd "D:\mern stack using micro services\ByteLeep\client"
npm run dev -- --host 0.0.0.0
```

```powershell
# Window 3: admin website (optional)
cd "D:\mern stack using micro services\ByteLeep\admin"
npm run dev -- --host 0.0.0.0
```

Open the URLs printed by Vite. By default, the student website is at `http://localhost:5173` and the admin website at `http://localhost:5174` (Vite may choose another free port). The API health page is `http://localhost:5000/`.

Check API status at `http://localhost:5000/api/health`. If MongoDB is reachable, the response reports `"mode":"full"`. If Atlas is unreachable, the API still stays running and reports `"mode":"limited"`; the websites and database-independent endpoints remain available, while login and database-backed content need MongoDB.

For a presentation, verify the website and API open before class, and keep all three terminal windows running. The student and admin apps use the local API at `http://localhost:5000/api`.

## Online compiler

Open the compiler from the student website and choose a language from the left side. Use **Program input (stdin)** for programs that read input, then click **Run**. C, C++, Java, Python, PHP, Go, Swift, Rust, and JavaScript run on the backend with a 10-second execution limit (Go and Swift get 30 seconds for their first compile). **Web Dev** opens the HTML/CSS/JavaScript in the browser preview. The backend uses a fresh temporary folder for every run and deletes it afterwards.

For C/C++ on this Windows PC, GCC/G++ is installed under `D:\ByteLeepTools\bin`; the runner discovers that toolchain automatically. If you copy the project to another machine, install GCC/G++ at a path without spaces and set `BYTELEEP_MINGW_BIN` in `backend/.env` to that machine's compiler folder.

If the health response says `"database":"disconnected"`, check that `MONGODB_URI` in `backend/.env` is valid, the Atlas cluster is running, and your current network is allowed in the cluster's Network Access settings. Without MongoDB, pages that load server data and login will not work. The Gemini feature also needs `GEMINI_API_KEY`.

## Stop

Press `Ctrl+C` in each service window.
