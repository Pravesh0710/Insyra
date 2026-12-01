# Insyra

### Business Data Automation & Intelligence Platform

**Insyra** is a full-stack business data automation platform built with **Python**, **FastAPI**, **Pandas**, **MySQL**, and **React (Vite)**. It turns messy CSV and Excel datasets into structured, actionable insights through automated data profiling, quality diagnostics, and one-click data cleaning.

---

## Key Features

- **Drag-and-Drop Dataset Upload:** Supports `.csv`, `.xls`, and `.xlsx` files via the web UI or REST API.
- **Automated Data Profiling:**
  - Dataset overview (rows, columns, memory usage, duplicate rows).
  - Column type detection (numeric, categorical, boolean, datetime).
  - Missing value analysis per column with percentage indicators.
  - Numerical statistics (mean, median, std dev, min/max, quartiles, skewness, IQR outlier detection).
  - Categorical breakdown (distinct counts and top frequent categories).
  - High-correlation detection (`|r| >= 0.7`) across numeric columns.
  - Severity-tagged data quality warnings (`high`, `medium`, `low`).
- **One-Click Data Cleaning:**
  - Removes duplicate rows.
  - Trims and normalizes whitespace in text columns.
  - Drops columns exceeding the missing-value threshold and imputes remaining nulls (median for numeric, mode for categorical).
  - Exports cleaned datasets to `cleaned files/`.
- **Interactive CLI & MySQL Logging:** Includes a terminal workflow (`main.py`) with MySQL activity logging (`database/database.py`) to track cleaning runs.

---

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 19, Vite | Interactive dashboard, drag-and-drop upload, tabbed profiler UI |
| Backend API | FastAPI, Uvicorn | REST endpoints for upload, profiling, and cleaning |
| Data Engine | Pandas, NumPy | Dataset profiling, anomaly detection, and cleaning |
| Database | MySQL, `mysql-connector-python` | Processing history and activity logging |
| Config | `python-dotenv` | Environment-based database credentials |

---

## Project Structure

```text
Insyra/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx          # Main dashboard, upload, tabbed profiler & clean summary
│   │   ├── App.css          # Component styles
│   │   └── index.css        # Theme variables and base styles
│   ├── index.html
│   └── package.json
├── server/                  # FastAPI backend & data engine
│   ├── api.py               # REST API routes (/upload, /profile, /clean)
│   ├── profiler.py          # Dataset profiling & quality warnings
│   ├── cleaner.py           # Automated data cleaning pipeline
│   └── netflix_customer_churn.csv  # Sample dataset
├── database/                # MySQL connection & logging
│   ├── database.py
│   └── credentials.env.example
├── main.py                  # Interactive CLI entry point
├── uploads/                 # Uploaded raw datasets
└── cleaned files/           # Exported cleaned datasets
```

---

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Pravesh0710/Insyra-.git
cd Insyra-
```

### 2. Install Python dependencies

```bash
pip install fastapi uvicorn python-multipart pandas numpy openpyxl mysql-connector-python python-dotenv
```

### 3. Configure MySQL (Optional for CLI logging)

Make sure MySQL Server is running, then create the database:

```sql
CREATE DATABASE Insyra_db;
```

Copy `database/credentials.env.example` to `database/credentials.env` and update your credentials:

```env
DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=your_password_here
DB_NAME=Insyra_db
```

> **Important:** Never commit `database/credentials.env` or real passwords to GitHub. It is already listed in `.gitignore`.

### 4. Install Frontend dependencies

```bash
cd client
npm install
cd ..
```

---

## Running the Application

### Web App (FastAPI + React)

1. **Start the backend API** (from the project root):

   ```bash
   uvicorn server.api:app --reload
   ```

   The API will be available at `http://localhost:8000` (interactive docs at `http://localhost:8000/docs`).

2. **Start the frontend** (in a second terminal):

   ```bash
   cd client
   npm run dev
   ```

   Open the local Vite URL shown in the terminal (typically `http://localhost:5173`).

### CLI Mode

You can also run the terminal-based profiler, cleaner, and MySQL history viewer directly:

```bash
python main.py
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Health check |
| `POST` | `/upload` | Upload a `.csv`, `.xls`, or `.xlsx` file |
| `GET` | `/profile/{filename}` | Generate full JSON profile report |
| `POST` | `/clean/{filename}` | Clean dataset and save to `cleaned files/` |

---

## Development Roadmap

- [x] Initial Python project setup
- [x] MySQL database connectivity & activity logging
- [x] CSV & Excel dataset validation, profiling, and cleaning
- [x] FastAPI REST backend (`/upload`, `/profile`, `/clean`)
- [x] React + Vite dashboard with drag-and-drop upload and tabbed profile views
- [ ] Direct cleaned file download endpoint in the web UI
- [ ] Dataset preview table (before & after cleaning)
- [ ] Web UI history tab connected to MySQL logs
- [ ] Configurable cleaning options (threshold, text casing, imputation strategy)

---

## Security

- Store database credentials in `database/credentials.env` (excluded via `.gitignore`).
- Validate uploaded file extensions before processing.
- Use least-privilege database permissions in production.

---

## Contributing

Contributions, suggestions, and improvements are welcome!

1. Fork the repository.
2. Create a feature branch (`git checkout -b feature/your-feature`).
3. Commit your changes.
4. Open a pull request.

---

## Developer

**Pravesh Pacholi**

- GitHub: [@Pravesh0710](https://github.com/Pravesh0710)

---

If you find this project useful, consider giving the repository a star.

**Insyra — Making Business Operations Smarter Through Automation.**
