const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

const requiredEnv = [
  "PBI_TENANT_ID",
  "PBI_CLIENT_ID",
  "PBI_CLIENT_SECRET",
  "PBI_WORKSPACE_ID",
  "PBI_REPORT_ID",
  "PBI_DATASET_ID"
];

function getMissingEnvVars() {
  return requiredEnv.filter((key) => !process.env[key]);
}

async function getAadAccessToken() {
  const tokenUrl = `https://login.microsoftonline.com/${process.env.PBI_TENANT_ID}/oauth2/v2.0/token`;
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: process.env.PBI_CLIENT_ID,
    client_secret: process.env.PBI_CLIENT_SECRET,
    scope: "https://analysis.windows.net/powerbi/api/.default"
  });

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Unable to get Azure AD token (${response.status}): ${errorBody}`
    );
  }

  return response.json();
}

async function getReportInfo(accessToken, workspaceId, reportId) {
  const url = `https://api.powerbi.com/v1.0/myorg/groups/${workspaceId}/reports/${reportId}`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Unable to fetch Power BI report (${response.status}): ${errorBody}`
    );
  }

  return response.json();
}

async function getEmbedToken(accessToken, workspaceId, reportId, datasetId) {
  const url = "https://api.powerbi.com/v1.0/myorg/GenerateToken";
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      reports: [{ id: reportId }],
      datasets: [{ id: datasetId }],
      targetWorkspaces: [{ id: workspaceId }]
    })
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Unable to generate embed token (${response.status}): ${errorBody}`
    );
  }

  return response.json();
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/powerbi/embed-info", async (req, res) => {
  const missing = getMissingEnvVars();
  if (missing.length > 0) {
    return res.status(500).json({
      message: "Missing required environment variables",
      missing
    });
  }

  const workspaceId = req.query.workspaceId || process.env.PBI_WORKSPACE_ID;
  const reportId = req.query.reportId || process.env.PBI_REPORT_ID;
  const datasetId = process.env.PBI_DATASET_ID;

  try {
    const tokenResponse = await getAadAccessToken();
    const aadAccessToken = tokenResponse.access_token;
    const report = await getReportInfo(
      aadAccessToken,
      workspaceId,
      reportId
    );
    const embedTokenResponse = await getEmbedToken(
      aadAccessToken,
      workspaceId,
      reportId,
      report.datasetId || datasetId
    );

    res.json({
      reportId: report.id,
      reportName: report.name,
      embedUrl: report.embedUrl,
      datasetId: report.datasetId || datasetId,
      workspaceId,
      accessToken: embedTokenResponse.token,
      tokenType: "Embed",
      expiresOn: embedTokenResponse.expiration
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to build Power BI embed payload",
      error: error.message
    });
  }
});

if (process.env.VERCEL !== "1") {
  app.listen(port, () => {
    console.log(`Backend running on http://localhost:${port}`);
  });
}

module.exports = app;
