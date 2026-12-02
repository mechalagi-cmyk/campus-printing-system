# PrintU — Campus Printing System

PrintU is a campus printing management system designed to simplify the document printing process for university students and help printing staff manage incoming print requests.

## Project Information

- **Project Name:** PrintU
- **Course:** ISAPMD
- **Project Path:** Path B
- **Team Size:** 5 Members
- **Platform:** Responsive Web Application
- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js
- **Database:** Supabase

## Project Objectives

- Simplify the printing order process.
- Enable students to submit print requests online.
- Help printing staff manage incoming orders.
- Allow students to monitor their printing order status.

## Features

### Student Portal

- Submit printing requests without creating an account.
- Enter personal information and document details.
- Choose print specifications, paper size, paper type, and number of copies.
- Track the request status.

### Admin Portal

- Secure login using Supabase Authentication.
- View submitted student requests.
- Monitor request statistics.
- Search and filter requests.
- Update printing order statuses.

## Technology Stack

- HTML
- CSS
- JavaScript
- Node.js
- Supabase Database
- Supabase Authentication
- Vercel

## Database

Student print requests are stored in the `print_orders` table in Supabase.

Admin account roles are managed through the `profiles` table.

## Run Locally

1. Install Node.js.
2. Open the project folder in VS Code.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Create a `.env` file in the project root using `.env.example` as a template.
5. Configure the Supabase URL and Secret Key in `.env`.
6. Copy `public/config.example.js` to `public/config.js`.
7. Configure the Supabase URL and Publishable Key in `public/config.js`.
8. Start the development server:

   ```bash
   npm run dev
   ```

9. Open http://localhost:3000.

## Deployment

PrintU is designed to be deployed using Vercel and connected to its GitHub repository.

Configure the following server-side environment variables in Vercel:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

The frontend uses the Supabase Publishable Key in `public/config.js`.

Never expose the Supabase Secret Key in frontend files or GitHub.

## Development Status

- Student print request submission: Implemented.
- Supabase database integration: Implemented.
- Admin authentication: Implemented.
- Admin request dashboard: Implemented.
- Request status management: Implemented.
- GitHub repository setup: In progress.
- Vercel deployment: In progress.