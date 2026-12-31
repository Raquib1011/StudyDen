# StudyDen

StudyDen is a full-stack MERN web application that helps students discover, share, and evaluate study spots across Dhaka. Users can explore study-friendly locations, check current crowd and noise levels through community check-ins, leave reviews, and help others find the best environment for studying.

---

## Features

### Study Spot Discovery

* Browse study locations across Dhaka
* View detailed information for each study spot
* Search and explore available locations

### Community Check-ins

* Report current crowd level
* Report noise level
* Help other students choose the best time to visit

### Reviews & Ratings

* Leave reviews for study spots
* Rate study environments
* Read feedback from other students

### User Authentication

* User registration
* Secure login using JWT authentication
* Password hashing with bcrypt

### Leaderboard

* View top contributors
* Encourage community participation

### Responsive Design

* Modern UI built with React and Tailwind CSS
* Responsive layout for desktop and mobile devices

---

## Tech Stack

### Frontend

* React
* Vite
* React Router
* Tailwind CSS v4

### Backend

* Node.js
* Express.js
* MongoDB
* Mongoose

### Authentication

* JSON Web Token (JWT)
* bcrypt

### APIs

* Barikoi Places API *

---

## Project Structure

```
StudyDen/
│
├── client/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── server/
│   ├── routes/
│   ├── models/
│   ├── middleware/
│   ├── controllers/
│   └── package.json
│
├── e2e/              # Playwright tests
│   ├── tests/
│   ├── support/
│   └── playwright.config.js
│
└── README.md
```

---

## Installation

### Clone the repository

```bash
git clone https://github.com/<your-username>/StudyDen.git
cd StudyDen
```

### Install dependencies

#### Client

```bash
cd client
npm install
```

#### Server

```bash
cd ../server
npm install
```

### Environment Variables

Create a `.env` file inside the server directory (see `server/.env.example`).

```env
PORT=9120
MONGODB_URI=mongodb://127.0.0.1:27017/studyden
JWT_SECRET=your_secret_key
BARIKOI_API_KEY=your_barikoi_key
GROQ_API_KEY=your_groq_key
```

`GROQ_API_KEY` is only needed for AI review summaries.

Create a second `.env` file inside the client directory.

```env
VITE_API_BASE_URL=http://localhost:9120
VITE_BARIKOI_API_KEY=your_barikoi_key
```

---

## Running the Project

### Backend

```bash
cd server
npm run dev
```

### Frontend

```bash
cd client
npm run dev
```

Open the application in your browser at:

```
http://localhost:5173
```

---

## Future Improvements

* Admin dashboard
* Barikoi API integration for automated location import
* Study spot analytics
* Favorites and bookmarks
* Image uploads
* Notifications
* Advanced filtering and recommendations

---

## Software Quality Assurance (SQA) & API Testing

The project includes an automated SQA testing pipeline to ensure backend endpoint reliability, proper HTTP status codes, payload structures, and latency thresholds.

Running Automated API Tests
Make sure your backend server is running on http://localhost:9120, then execute:

```bash
cd server
npm run test:api
```
Test Suite Coverage

* Server Health Check (GET /api/health): Verifies server response, status 200 OK, and execution time under 500ms.

* Public Home Stats (GET /api/home/stats): Validates JSON response structure and public metrics retrieval.

* Spots Directory (GET /api/spots): Ensures correct spot fetching and payload integrity.

Generating Visual Reports
Executing npm run test:api automatically builds an interactive HTML execution report saved inside server/newman/. Open the .html file in any web browser to view detailed visual test assertions.

---


### Visual Test Execution Report

![Newman API Test Dashboard](./docs/newman-dashboard.png)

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

## Learning Outcomes

This project demonstrates experience with:

---

* Full-stack MERN development
* REST API development
* JWT authentication
* MongoDB database design
* React component architecture
* Responsive UI development
* State management
* CRUD operations
* Client-server communication
* Automated Software Quality Assurance (SQA) and API testing using Postman & Newman CLI.
* CI-ready CLI test integration and visual reporting.
