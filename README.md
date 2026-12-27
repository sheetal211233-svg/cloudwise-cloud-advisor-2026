# CloudWise – Cloud Cost & Workload Advisor

CloudWise is a cloud workload analysis platform that helps users choose suitable cloud service and deployment models, estimate infrastructure costs, and understand resource utilization.

## Live Demo
https://cloudwise-cloud-advisor-2026.onrender.com/

## Features
- Workload analysis based on users, storage and traffic.
- Cloud service model recommendations.
- Deployment model recommendations.
- Monthly cost comparison of IaaS, Reserved IaaS, PaaS, SaaS and On-premise.
- Elasticity simulation.
- Scenario saving and comparison.
- REST API for workload estimation.
- Shareable scenario URLs.

## Technology Stack
- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express.js
- Database integration: Supabase
- Deployment: Render
- Version Control: GitHub

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /health | Health check |
| POST | /api/estimate | Workload cost estimation |
| POST | /api/scenarios | Save scenario |
| GET | /api/scenarios | List scenarios |
| GET | /scenario/:id | View shared scenario |
| DELETE | /api/scenarios/:id | Delete scenario |

## Run Locally

1. Clone the repository.
2. Open the backend folder.
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000`.

## Project Structure

- backend/ – Express API and cost calculator
- frontend/ – Web application
- index.html – Main frontend file

## Future Improvements
- Persistent cloud database.
- AI-powered workload analysis.
- PDF cost reports.
- Advanced cloud optimization.

## Hackathon Project
Cloud Hackathon 2026

Developed using Node.js, Express.js, HTML, CSS and JavaScript.
