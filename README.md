# Scalable Export System (Express + Next.js)

A production-grade export system featuring a dedicated Express.js backend and a Next.js frontend.

## Architecture

```mermaid
graph TD
    User([User]) -->|Filters| FE[Frontend Next.js]
    FE -->|API Calls :3001| BE[Express Backend]
    BE -->|Job Management| DB[(MongoDB)]
    
    Worker[Background Worker] -->|Poll & Stream| DB
    Worker -->|Pipe to Disk| Disk[backend/public/exports/*.csv]
    
    FE -->|Download| Download[Express Download API]
    Download -->|Stream File| Disk
```

## Quick Start (3 Steps)

### 1. Install dependencies
Install all backend and frontend dependencies automatically from the root directory:
```bash
npm install
```
> [!NOTE]
> This command will automatically install dependencies for both the `backend` and `frontend` folders.


### 2. Start Application
Launch both the frontend (Next.js) and backend (Express) concurrently:
```bash
npm run dev
```
- Frontend: [http://localhost:3000](http://localhost:3000)
- Backend: [http://localhost:3001](http://localhost:3001)

### 3. Start Background Worker
In a separate terminal, start the background job processor:
```bash
npm run worker
```

---

## Additional Commands

### Seed Data
To populate the database with dummy records for testing:
```bash
npm run seed
```


## Key Technologies
- **Backend**: Express.js, Mongoose, csv-stringify, Helmet (security).
- **Frontend**: Next.js, React Hooks (poll for status).
- **Database**: MongoDB (Cursor-based streaming).
