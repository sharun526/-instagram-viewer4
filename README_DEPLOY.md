# Instagram ID Viewer (Backend + Frontend)

## How it works
- `server.js` serves the frontend and provides API endpoints:
  - `GET /api/ids` - returns list of usernames plus live-scraped `profilePicUrl`
  - `POST /api/ids` - add a username (Basic Auth)
  - `GET /` - serves the frontend

- The server scrapes Instagram profile pages (server-side) and extracts the profile picture via og:image meta tag (cheerio + axios).

## Run locally
1. Install Node 16+
2. npm install
3. npm start
4. Visit http://localhost:3000

## Deploy
- Push to GitHub and deploy to Render as a Web Service.
- Build command: `npm install`
- Start command: `npm start`
- Set env vars (optional): ADMIN_USER, ADMIN_PASS

