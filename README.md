# BandFinder

## Overview
BandFinder is a full-stack web platform for connecting music bands with audiences and event organizers. It supports band discovery, public event browsing on an interactive map, private booking requests, role-based dashboards (User, Band, Admin), and review moderation. The project combines a Node.js/Express backend with a multi-page frontend and a MySQL relational database.

## Features
- Role-based authentication and session management for Users, Bands, and Admin.
- Band catalog with search, filtering, and profile pages.
- Public event discovery with geolocation sorting and map visualization.
- Private event booking workflow with request status tracking (requested, to be done, rejected, done).
- Band dashboard for event request handling, event CRUD, messaging, reviews, and analytics.
- User dashboard for booking requests, event tracking, messaging, and review submission.
- Admin dashboard for user management, review moderation, and platform statistics.
- Address verification and geocoding support for event and profile locations.
- AI-powered natural language assistant endpoints for search and music Q&A.

## Technologies Used
- JavaScript (Frontend + Backend)
- HTML5, CSS3
- Node.js + Express
- MySQL (mysql2)
- Express Session, Helmet, Express Rate Limit
- jQuery
- Leaflet (OpenStreetMap tiles)
- Google Charts
- RapidAPI Geocoding API
- OpenAI SDK (configured with Cerebras-compatible endpoint)

## Project Structure
- installation/: Setup notes and quick installation steps.
- software/webproject/Backend/: Server-side code.
- software/webproject/Backend/app.js: Main Express application, routing, middleware, and server bootstrap.
- software/webproject/Backend/database.js: Database connection and schema initialization/drop logic.
- software/webproject/Backend/databaseInsert.js: Seed/insert helpers for users, bands, events, messages, and reviews.
- software/webproject/Backend/databaseQueriesUsers.js: User query helpers.
- software/webproject/Backend/databaseQueriesBands.js: Band query helpers.
- software/webproject/Backend/databaseQueriesAdmin.js: Admin queries (moderation and statistics).
- software/webproject/Backend/resources.js: Seed dataset used for initial records.
- software/webproject/Frontend/: Multi-page UI for guest, user, band, and admin flows.
- software/webproject/Frontend/js/: Client-side logic (auth, dashboards, map, validation, API calls).
- software/webproject/Frontend/css/: Styling per page/module.
- software/webproject/image/: Static image assets.

## How to Run
1. Install prerequisites:
   - Node.js 18+ recommended
   - MySQL running on localhost:3306 (XAMPP is supported)
2. Open a terminal in software/webproject/Backend.
3. Install backend dependencies:
   - npm install
4. Start the backend server:
   - node app.js
5. Initialize the database schema (first run):
   - Open http://localhost:3000/initdb
6. Seed sample data (optional but recommended):
   - Open http://localhost:3000/insertRecords
7. Open the application in a browser:
   - http://localhost:3000

## Notes
- Default database configuration expects MySQL root user with empty password on localhost:3306.
- Data model includes users, bands, public/private events, messages, reviews, and profile visits.
- Some frontend features rely on external CDN scripts (Leaflet, Google Charts, jQuery).
- Geocoding and AI features require valid API credentials for production use.
- API keys/secrets should be moved to environment variables (.env) before deployment.
- Security hardening is partially implemented (Helmet, rate limiting, sessions), but additional production controls are recommended.
