# StudyDen

[![E2E tests](https://github.com/Raquib1011/StudyDen/actions/workflows/e2e.yml/badge.svg)](https://github.com/Raquib1011/StudyDen/actions/workflows/e2e.yml)

StudyDen is a full-stack MERN web application that helps students discover, share, and evaluate study spots across Dhaka. Users can explore study-friendly locations, check current crowd and noise levels through community check-ins, leave reviews, and join study events.

StudyDen started as a CSE471 group project at BRAC University ([original repository](https://github.com/RafyPrappo/StudyDen)). This fork continues it independently, with a focus on fixing defects and automated testing. See [Improvements in this fork](#improvements-in-this-fork).

---

## Features

### Study spots

* Browse study spots and see each one on a map, with directions
* Post a new spot by searching for a place or clicking the map
* Search by title, address or description
* Filter by type, several amenities at once, and minimum rating
* Save favourite spots, and list spots that match your saved preferences
* Report a spot that is wrong or closed

### Check-ins and analytics

* Report the current crowd and noise level
* See average crowd, average noise, peak hour (Dhaka time) and recent check-ins for each spot

### Reviews and ratings

* Rate and review a spot after checking in
* Confirm which amenities are really available

### Study events

* Create, join, share and favourite study events
* Location-based attendance and endorsements for hosts
* Optional Google Calendar sync

### Points and community

* Earn points and badges for contributing
* Leaderboard, profiles with photos, and notifications

### Administration

* Dashboard for members, spot approval and reported spots
* Import nearby places from Barikoi

### Accounts and design

* Registration and login with JWT in an HTTP-only cookie, and passwords hashed with bcrypt
* Responsive layout for desktop and mobile

---

## Tech Stack

| Part | Technology |
| --- | --- |
| Frontend | React 19, Vite, React Router, Tailwind CSS v4 |
| Backend | Node.js, Express, Mongoose 9 |
| Database | MongoDB |
| Outside services | Barikoi (maps and places), Google Calendar (optional) |
| Testing | Playwright, Newman (Postman), GitHub Actions |

---

## Project Structure

```
StudyDen/
│
├── client/               # React app
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── services/     # Calls to the API
│
├── server/               # Express API
│   ├── src/
│   │   ├── constants/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   └── StudyDen_API_TestSuite.json
│
├── e2e/                  # Playwright tests
│   ├── tests/
│   ├── support/
│   └── playwright.config.js
│
└── .github/workflows/    # Runs the tests on GitHub
```

---

## Installation

You need **Node.js 22.12 or newer** and **MongoDB**, either on your computer or on MongoDB Atlas.

```bash
git clone https://github.com/Raquib1011/StudyDen.git
cd StudyDen/server
npm install
cd ../client
npm install
```

### Environment variables

Create a `.env` file inside the server directory (see `server/.env.example`).

```env
PORT=9120
MONGODB_URI=mongodb://127.0.0.1:27017/studyden
JWT_SECRET=your_secret_key
BARIKOI_API_KEY=your_barikoi_key
```

Optional: `GROQ_API_KEY` for the AI review summary route, and `FRONTEND_URL` for the address of a deployed client.

Create a second `.env` file inside the client directory.

```env
VITE_API_BASE_URL=http://localhost:9120
VITE_BARIKOI_API_KEY=your_barikoi_key
```

---

## Running the Project

Start the server and the client in two terminals:

```bash
cd server
npm run dev
```

```bash
cd client
npm run dev
```

Then open http://localhost:5173.

> Each time the server starts, it deletes events that began more than 24 hours ago from the database in `MONGODB_URI`. Use a local database for development.

---

## Improvements in this fork

### Defects fixed

| Problem | Fix |
| --- | --- |
| Logged-out visitors opening the home or register page were sent to login | Only an expired session now redirects to login |
| A wrong password showed "Session expired" | The real reason, "Invalid credentials", is shown |
| Peak hour was shown in UTC, six hours early | Calculated in Dhaka time |
| Searching for characters such as `(` crashed with a 500 error | Search text is treated as plain text |
| Spots with the "Smoking Zone" amenity could not be saved | One shared amenity list for the whole server |
| When searching quickly, an old answer could replace newer results | Outdated answers are ignored |
| Analytics needed a page reload after a check-in | They update immediately |

### New and updated

* **Filter popup:** choose several amenities and a minimum rating together. It replaces a row of buttons that could not be reached on narrow screens.
* **Automated tests:** Playwright tests for the browser and the API, run by GitHub Actions on every push.
* **Dependencies:** security updates, including Mongoose 8 to 9. Production packages have no known critical or high vulnerabilities as of December 2026.

---

## Playwright E2E Tests

[![E2E tests](https://github.com/Raquib1011/StudyDen/actions/workflows/e2e.yml/badge.svg)](https://github.com/Raquib1011/StudyDen/actions/workflows/e2e.yml)

End-to-end tests open StudyDen in a real browser and use it the way a student would. Browser tests run on Desktop Chrome and on an emulated Pixel 7 phone.

| Area | What is checked |
| --- | --- |
| Home page | Welcome content and navigation, including the phone menu |
| Login | Correct password, wrong password, protected pages |
| Create a study spot | A posted spot is saved and listed; a spot without a location is rejected |
| Search and filter | Area, several amenities, minimum rating, and all of them combined |
| Spot analytics | Crowd, noise and peak hour, and the update after a check-in |
| API | Health check under 500 ms, home stats, spots list, special characters in search |

### Run the tests locally

You need MongoDB running on your computer (port 27017). Install everything once:

```bash
cd server && npm install
cd ../client && npm install
cd ../e2e && npm install && npx playwright install chromium
```

Then, from the main project folder:

```bash
npm run test:e2e          # run all tests
npm run test:e2e:ui       # visual mode: watch every step
npm run test:e2e:report   # open the HTML report of the last run
```

A failed test saves a screenshot and a trace (a recording you can replay step by step) in the report.

### How it works

* Playwright starts its own copy of the server (port 9121) and client (port 5174) with a separate database, `studyden_e2e`. Development data is never touched.
* The tests refuse to run against any address that is not on your own computer, because they create and delete data.
* Each test creates its own account and spots, so tests can run in parallel and in any order.
* Only outside services (the Barikoi map and Google Fonts) are replaced with fixed answers. StudyDen's own server and database are real.

### Continuous integration

GitHub Actions runs the tests on every push to `main` and on every pull request, using a temporary MongoDB. No repository secrets are needed. To see the report, open the run in the **Actions** tab and download **playwright-report** under Artifacts.

---

## Newman API Tests

A smaller Postman collection checks three public endpoints of a running server: health, home stats and the spots list. Start the server on http://localhost:9120, then run:

```bash
cd server
npm run test:api
```

An HTML report is saved in `server/newman/`.

![Newman API Test Dashboard](./docs/newman-dashboard.png)

---

## Future Improvements

* Show AI review summaries on the spot page (the server route already exists)
* Delete a spot's reviews and check-ins together with the spot
* Extend the browser tests to events, the leaderboard and the admin pages

---

## Learning Outcomes

This project demonstrates experience with:

* Full-stack MERN development and REST API design
* JWT authentication
* MongoDB data modelling and aggregation
* React component architecture and responsive design
* End-to-end and API testing with Playwright, Postman and Newman
* Continuous integration with GitHub Actions
* Finding, fixing and regression-testing defects, including a race condition
