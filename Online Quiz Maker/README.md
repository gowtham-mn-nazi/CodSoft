# Online Quiz Maker (Level 2)
 
 A full-stack quiz platform where users can create and take quizzes. It includes user authentication, quiz creation with multiple-choice questions, taking quizzes one question at a time, instant results, and a responsive UI inspired by the reference design.
 
 ## Features
 - **Home**: Welcome page with quick actions to create or take quizzes.
 - **Authentication**: Register, login, logout using secure httpOnly cookie-based JWTs.
 - **Quiz Creation**: Add a title, description, and any number of questions and options. Mark correct answers.
 - **Quiz Listing**: Browse all available quizzes.
 - **Quiz Taking**: See questions one-by-one with clean, mobile-friendly UI. Submit answers to see your score.
 - **Results**: Instant score and correct answers highlighting.
 - **Mobile Responsive**: Works well on phones and desktops.
 
 ## Tech Stack
 - **Backend**: Node.js, Express, SQLite3
 - **Auth**: JWT (httpOnly cookie)
 - **Frontend**: Vanilla JS (ES modules), HTML, CSS
 
 ## Directory Structure
 ```
 CODSOFT_TASK_2/
 ├─ server/
 │  ├─ package.json
 │  ├─ .env.example
 │  └─ src/
 │     ├─ index.js           # Express app + static client hosting
 │     ├─ db.js              # SQLite helpers (run/get/all)
 │     ├─ initDb.js          # DB schema creation
 │     ├─ utils/auth.js      # JWT, bcrypt, middleware
 │     └─ routes/
 │        ├─ auth.js         # register/login/me/logout
 │        ├─ quizzes.js      # create/list/get/delete quiz
 │        └─ attempts.js     # submit answers, scoring, results
 └─ client/
    ├─ index.html
    ├─ styles.css
    └─ js/
       ├─ api.js             # Fetch helpers to backend
       └─ app.js             # Simple SPA router + pages
 ```
 
 ## Getting Started
 1. Install server dependencies (from project root):
    ```powershell
    npm install --prefix server
    ```
 
 2. Configure environment variables:
    - Copy `server/.env.example` to `server/.env` and update `JWT_SECRET`.
 
 3. Run the app (Express also serves the frontend):
    ```powershell
    npm run dev --prefix server
    ```
    Then open http://localhost:4000
 
 ## Usage Flow
 - **Register** a new account, then **Login**.
 - Go to **Create Quiz** to add questions and mark correct options.
 - Navigate to **Browse Quizzes**, choose a quiz, and **Take** it.
 - On submission, see your **Results** with score and correct answers.
 
 ## API Overview
 - `POST /api/auth/register` — `{ username, password }`
 - `POST /api/auth/login` — sets httpOnly cookie, returns `{ id, username }`
 - `POST /api/auth/logout`
 - `GET /api/auth/me` — current user
 - `GET /api/quizzes` — list quizzes
 - `POST /api/quizzes` — create new quiz (auth required)
 - `GET /api/quizzes/:id` — quiz with questions and options
 - `POST /api/attempts/:quizId/submit` — `{ answers: [{ question_id, selected_option_id }] }` → returns score and correct answers
 
 ## Attribution
 Inspired by: `jamesqquick/Build-A-Quiz-App-With-HTML-CSS-and-JavaScript` and the attached reference UI.