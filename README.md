# AirSA

Web app for analyzing AirSA flight-seat status data.

## Project layout
- `backend/`: Flask API and MongoDB connection
- `backend/templates/` and `backend/static/`: web interface
- `mapreduce/`: Hadoop MapReduce Java code
- `database/`: MongoDB schema and query notes
- `data/`: local data files (do not commit private or full source data)

## Run the starter web app
```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
py backend\app.py
```
Open http://127.0.0.1:5000.

## Team branches
- `HOANGCONGTIEN`
- `VUHOANGANH`
- `PHAMVANTHAI`
- `NGHIEMVANTRONG`
