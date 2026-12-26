const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");

const { estimateWorkload } = require("./calculator");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Frontend folder
const FRONTEND_PATH = path.join(__dirname, "../frontend");
app.use(express.static(FRONTEND_PATH));

// Local database fallback
const DATA_FILE = path.join(__dirname, "scenarios.json");

// Supabase connection
let supabase = null;

if (
    process.env.SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
) {
    const { createClient } = require("@supabase/supabase-js");

    supabase = createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
    );
}

// Read local scenarios
function readLocalScenarios() {
    try {
        if (!fs.existsSync(DATA_FILE)) {
            return [];
        }

        const data = fs.readFileSync(DATA_FILE, "utf8");
        return JSON.parse(data || "[]");

    } catch (error) {
        console.error("Read error:", error);
        return [];
    }
}

// Write local scenarios
function writeLocalScenarios(scenarios) {
    fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(scenarios, null, 2)
    );
}

// Home Page
app.get("/", (req, res) => {
    res.sendFile(path.join(FRONTEND_PATH, "index.html"));
});

// Health Check API
app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        service: "CloudWise API",
        database: supabase ? "supabase-configured" : "local-fallback"
    });
});

// Workload Estimation API
app.post("/api/estimate", (req, res) => {
    try {
        const result = estimateWorkload(req.body);

        res.json({
            success: true,
            ...result
        });

    } catch (error) {
        console.error("Estimate error:", error);

        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

// Save Scenario API
app.post("/api/scenarios", async (req, res) => {
    try {
        const estimate = estimateWorkload(req.body);

        const scenario = {
            id: randomUUID(),
            name: (req.body.name || "CloudWise scenario")
                .toString()
                .slice(0, 80),
            created_at: new Date().toISOString(),
            input: req.body,
            estimate
        };

        if (supabase) {
            const { data, error } = await supabase
                .from("scenarios")
                .insert({
                    id: scenario.id,
                    name: scenario.name,
                    input: scenario.input,
                    estimate: scenario.estimate
                })
                .select()
                .single();

            if (error) throw error;

            return res.status(201).json({
                success: true,
                scenario: data,
                share_url: `/scenario/${scenario.id}`
            });
        }

        const all = readLocalScenarios();
        all.push(scenario);
        writeLocalScenarios(all);

        res.status(201).json({
            success: true,
            scenario,
            share_url: `/scenario/${scenario.id}`,
            note: "Saved locally on this server."
        });

    } catch (error) {
        console.error("Save error:", error);

        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

// Get All Scenarios API
app.get("/api/scenarios", async (req, res) => {
    try {
        if (supabase) {
            const { data, error } = await supabase
                .from("scenarios")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) throw error;

            return res.json({
                success: true,
                scenarios: data
            });
        }

        res.json({
            success: true,
            scenarios: readLocalScenarios()
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get Single Scenario - Shareable Webpage
app.get("/scenario/:id", async (req, res) => {
    try {
        const id = req.params.id;
        let scenario;

        if (supabase) {
            const { data, error } = await supabase
                .from("scenarios")
                .select("*")
                .eq("id", id)
                .maybeSingle();

            if (error) throw error;
            scenario = data;

        } else {
            scenario = readLocalScenarios().find(
                item => String(item.id) === String(id)
            );
        }

        if (!scenario) {
            return res.status(404).send("Scenario not found");
        }

        const input = scenario.input || {};
        const estimate = scenario.estimate || {};
        const costs = estimate.monthlyCosts || [];
        const recommendation = estimate.recommendation || {};

        const escape = value => String(value ?? "").replace(
            /[&<>"']/g,
            char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            }[char])
        );

        const rows = costs.map(item => `
            <tr>
                <td>${escape(item.model || item.name)}</td>
                <td>₹${Number(item.compute || 0).toLocaleString("en-IN")}</td>
                <td>₹${Number(item.storage || 0).toLocaleString("en-IN")}</td>
                <td>₹${Number(item.transfer || 0).toLocaleString("en-IN")}</td>
                <td><b>₹${Number(item.total || 0).toLocaleString("en-IN")}</b></td>
            </tr>
        `).join("");

        res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>CloudWise | Shared Scenario</title>

            <style>
                body {
                    margin: 0;
                    padding: 30px;
                    background: #f4f7fb;
                    color: #17243a;
                    font-family: Arial, sans-serif;
                }

                .container {
                    max-width: 950px;
                    margin: auto;
                }

                .header {
                    background: linear-gradient(120deg, #1c2e52, #4263eb);
                    color: white;
                    padding: 30px;
                    border-radius: 16px;
                }

                .card {
                    background: white;
                    padding: 22px;
                    margin-top: 20px;
                    border-radius: 14px;
                    box-shadow: 0 8px 25px rgba(0,0,0,.05);
                    overflow-x: auto;
                }

                .grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
                    gap: 15px;
                }

                .metric {
                    background: #f4f7fb;
                    padding: 16px;
                    border-radius: 10px;
                }

                .metric strong {
                    display: block;
                    font-size: 20px;
                    margin-top: 8px;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    min-width: 550px;
                }

                th, td {
                    padding: 13px;
                    border-bottom: 1px solid #e6ebf2;
                    text-align: left;
                }

                th {
                    color: #68778d;
                }

                .footer {
                    text-align: center;
                    margin-top: 25px;
                    color: #68778d;
                    font-size: 13px;
                }
            </style>
        </head>

        <body>
            <div class="container">

                <div class="header">
                    <h1>☁ CloudWise</h1>
                    <h2>${escape(scenario.name || "Shared Scenario")}</h2>
                    <p>Cloud Workload Analysis Report</p>
                </div>

                <div class="card">
                    <h2>Workload Details</h2>

                    <div class="grid">
                        <div class="metric">
                            Users
                            <strong>${escape(input.users)}</strong>
                        </div>

                        <div class="metric">
                            Storage
                            <strong>${escape(input.storageGB)} GB</strong>
                        </div>

                        <div class="metric">
                            Data Transfer
                            <strong>${escape(input.dataOutGB)} GB</strong>
                        </div>
                    </div>
                </div>

                <div class="card">
                    <h2>Cloud Recommendation</h2>

                    <div class="grid">
                        <div class="metric">
                            Service Model
                            <strong>${escape(recommendation.serviceModel || "N/A")}</strong>
                        </div>

                        <div class="metric">
                            Deployment Model
                            <strong>${escape(recommendation.deploymentModel || "N/A")}</strong>
                        </div>
                    </div>
                </div>

                <div class="card">
                    <h2>Monthly Cost Comparison</h2>

                    <table>
                        <thead>
                            <tr>
                                <th>Model</th>
                                <th>Compute</th>
                                <th>Storage</th>
                                <th>Transfer</th>
                                <th>Total</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${rows}
                        </tbody>
                    </table>
                </div>

                <div class="footer">
                    Generated by CloudWise | Cloud Cost & Workload Advisor
                </div>

            </div>
        </body>
        </html>
        `);

    } catch (error) {
        console.error("Scenario error:", error);
        res.status(500).send("Unable to load scenario.");
    }
});

// Start Server (ONLY ONCE)
app.listen(PORT, () => {
    console.log(`CloudWise API running at http://localhost:${PORT}`);
});