# Elcivilo — Civil Engineering Academic Portal

![React](https://img.shields.io/badge/React-18-164B78?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-2878A8?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-252C32?style=flat-square&logo=vite&logoColor=FFD43B)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-2878A8?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Optional_Backend-164B78?style=flat-square&logo=supabase&logoColor=white)

A modern, responsive web application designed as a centralized academic repository and utility suite for Civil Engineering students across Semesters 1 through 8. Built with a technical-drafting aesthetic—combining Blueprint Blue, Cool Concrete, and Construction Safety Yellow—with full dark/light theme support.

---

## Overview

Elcivilo is structured around a **two-tier architecture**:

1. **Open Student Portal (No Login Required):** Students can browse semesters and subjects, preview and download study materials, filter past papers, track deadlines, calculate SGPA, and consult reference codes immediately without creating an account.
2. **Protected Administration Workspace:** Authenticated administrators can upload, organize, and manage academic documents, notifications, assignments, and reference materials.

The application supports **cloud persistence** via Supabase when configured, and gracefully falls back to **browser-local storage** for standalone or offline development.

---

## Core Modules & Features

### Academic Navigation
- **Semester & Subject Browser:** Direct navigation from Semesters 1–8 into subject-level resource hubs.
- **Global Search (`Ctrl+K`):** Instant search across subjects, notes, syllabi, and question papers.
- **Document Preview & Bookmarks:** In-app file preview modal, one-click downloads, and a saved resources list.

### Primary Functional Sections
1. **Syllabus Repository** — Semester-wise course syllabi with preview, download, and keyword search.
2. **Class Notes** — Lecture notes grouped by unit/module with semester and subject filtering.
3. **Question Papers Archive** — Examination papers filterable by semester, year, and exam type.
4. **Supply Special Notes** — High-yield revision digests and formula sheets curated for supplementary exams.
5. **Notifications & Deadlines** — Categorized academic alerts with live countdown timers.
6. **Assignments** — Problem statements and assignment briefs organized by semester and subject.
7. **SGPA Calculator** — Semester-aware grade point calculator supporting both grade and marks input modes with target tracking.
8. **IS Codes & Reference Tables** — Searchable civil engineering standards and reference sheets paired with an interactive unit converter.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 18, TypeScript 5 |
| **Build Tool** | Vite 6 |
| **Routing** | React Router v7 |
| **Styling** | Tailwind CSS 3 |
| **Icons** | Lucide React |
| **Backend (Optional)** | Supabase (Auth, Postgres, Storage) |

---

## Getting Started

### Prerequisites
- **Node.js** v18 or higher
- **npm** (or a compatible Node package manager)

### Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd Elcivilo-Civil-Engineering-Portal
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables (optional):**

   Copy `.env.example` to `.env` if you want to connect a Supabase backend:
   ```bash
   cp .env.example .env
   ```
   Update the values in `.env` with your own project credentials:
   ```env
   VITE_SUPABASE_URL="https://your-project.supabase.co"
   VITE_SUPABASE_ANON_KEY="your-anon-key"
   VITE_APP_NAME="Elcivilo Academic Portal"
   VITE_MAX_FILE_SIZE_MB=25
   ```
   > **Note:** If Supabase environment variables are not provided, the portal automatically runs in standalone mode using browser `localStorage`. Never commit `.env` or real credentials to version control.

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   The app runs at `http://localhost:3000`.

### Build & Preview

```bash
npm run build
npm run preview
```

---

## Project Structure

```text
├── public/                 # Static assets and SPA routing rules
├── src/
│   ├── components/
│   │   ├── admin/          # Authenticated administration views
│   │   ├── common/         # Reusable UI primitives and modals
│   │   ├── layout/         # Navbar, footer, and page shell
│   │   ├── pages/          # Semester, subject, and saved resource pages
│   │   └── sections/       # Core functional module views
│   ├── context/            # Application and authentication state providers
│   ├── data/               # Default seed structure for standalone mode
│   ├── lib/                # Backend client initialization
│   ├── services/           # Local persistence service
│   ├── types/              # Shared TypeScript definitions
│   └── utils/              # Formatting and SGPA calculation helpers
├── supabase/               # Database schema and setup scripts
├── .env.example            # Template for environment variables
├── vercel.json             # SPA rewrite configuration for Vercel
└── vite.config.ts          # Vite bundler configuration
```

---

## Deployment

Elcivilo compiles into a static Single-Page Application (`dist/`):
- **Vercel / Netlify:** SPA rewrite rules are preconfigured via `vercel.json` and `public/_redirects`.
- **Supabase Setup:** Apply the SQL schema in `supabase/` to your own Supabase project before connecting production environment variables.
