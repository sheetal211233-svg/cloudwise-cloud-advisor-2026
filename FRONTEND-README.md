# CloudWise – Fresh Frontend Prototype

## Run
1. Extract the ZIP.
2. Open the `CloudWise_Fresh` folder in VS Code.
3. Open `index.html` in Chrome, or use the VS Code Live Server extension.
4. Go to **Workload Analyzer** → choose **College ERP** → click **Load template** → **Analyze workload**.

## Features
- Overview dashboard
- Workload analyzer with 24-hour traffic inputs and templates
- Rule-based service/deployment recommendation
- Five-model monthly cost comparison
- Elasticity simulator
- Save/delete/compare scenarios in browser local storage
- How We Decide page with rate card and assumptions

## Important limitations
This is a frontend-only prototype. It does not include a server-side `POST /api/estimate`, `/health`, cloud database, persistent shareable `/scenario/{id}` links, or deployment. Browser local storage is not a cloud database. Do not describe these backend features as implemented.
