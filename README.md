#  Context-Aware Rate Limiter API

[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-green.svg)](https://nodejs.org/)
[![Framework](https://img.shields.io/badge/framework-Express%205.x-blue.svg)](https://expressjs.com/)
[![License](https://img.shields.io/badge/license-ISC-orange.svg)](https://opensource.org/licenses/ISC)
[![Scale](https://img.shields.io/badge/architecture-Modular%20MVC-brightgreen.svg)]()

A production-grade, highly optimized, and **Context-Aware Rate Limiter** built with Express.js. This middleware dynamically controls traffic flow and intercepts abusive requests based on:
1. **Endpoint Type / Sensitivity (Context)**: Heavy computing tasks (e.g., AI generation) vs. lightweight database operations (e.g., reading/listing data).
2. **User Subscription Tiers**: Prioritized quotas matching user classifications (`free` and `paid`) extracted from HTTP headers.
3. **Client Identifier**: Unique client identification tracked via IP addresses.

---

##  Architecture & Request Pipeline

```mermaid
graph TD
    A[Client Request] --> B[Retrieve Client IP]
    B --> C{Verify x-user-tier Header}
    C -->|Missing / Invalid| D[Assign 'free' Tier]
    C -->|Valid 'paid' / 'free'| E[Assign Specified Tier]
    D --> F[Identify Endpoint Type Context 'ai' or 'read']
    E --> F
    F --> G[Build Cache Key: IP:Tier:EndpointType]
    G --> H[Check In-Memory Store Map]
    H --> I{Is Current Window Expired?}
    I -->|Yes| J[Reset Count to 0 & WindowStart to CurrentTime]
    I -->|No| K[Proceed to Count Check]
    J --> L{Does Count >= Limit?}
    K --> L
    L -->|Yes| M[Return 429 Too Many Requests JSON & Retry-After]
    L -->|No| N[Increment Count & Update Store]
    N --> O[Inject HTTP X-RateLimit Headers]
    O --> P[Pass to Controller Route Handler]
```

---

##  Tech Stack & Core Dependencies

- **Runtime Environment:** [Node.js](https://nodejs.org/) (ES Modules, `"type": "module"`)
- **Backend Framework:** [Express.js v5.x](https://expressjs.com/) (Next-generation web framework)
- **State Storage:** Standard high-performance In-Memory `Map` globally cached to prevent memory leaks and support high-throughput lookups.

---

##  Directory Structure

The project conforms to clean, modular, and scalable software design patterns:

```text
yash_Nestack_Submission/
├── src/
│   ├── config/
│   │   └── rateLimiterRules.js   # Defines rate limit thresholds for tiers & endpoints
│   ├── constants/
│   │   └── tiers.js              # Supported tier definitions (free, paid)
│   ├── controllers/
│   │   ├── aiController.js       # Express route handlers for AI processing
│   │   └── dataController.js     # Express route handlers for data fetching
│   ├── middleware/
│   │   ├── endPointType.js       # Sets context on standard Express request objects
│   │   └── rateLimiter.js        # Main rate limiting logic, tracking, & header injection
│   ├── routes/
│   │   ├── aiRoutes.js           # Declarative endpoints for AI-related requests
│   │   └── dataRoutes.js         # Declarative endpoints for Data-related requests
│   ├── store/
│   │   └── memoryStore.js        # Singleton global memory store for state tracking
│   ├── utils/
│   │   └── getClientIdentifier.js# Utility function resolving unique client IP
│   └── app.js                    # Express app initialization & route registration
├── package.json                  # Project manifest, commands, and dependencies
├── server.js                     # Root entry point initializing the HTTP server
└── README.md                     # Documentation (This file)
```

---

##  Rate Limiting Policy Matrix

Limits are dynamically computed by combining **User Tier** and **Endpoint Sensitivity**. The configurations are stored in `src/config/rateLimiterRules.js`:

| Subscription Tier (`x-user-tier`) | Endpoint Context (`req.endpointType`) | Allowed Limit | Time Window (Seconds) | Burst Protection Ratio |
| :--- | :--- | :--- | :--- | :--- |
| **Free** (Default) | `ai` (High Cost) | **5 requests** | 60s | 0.08 req/sec |
| **Free** (Default) | `read` (Low Cost) | **30 requests** | 60s | 0.50 req/sec |
| **Paid** | `ai` (High Cost) | **30 requests** | 60s | 0.50 req/sec |
| **Paid** (Premium) | `read` (Low Cost) | **100 requests** | 60s | 1.67 req/sec |

---

##  API Endpoint Reference

### 1. AI Processing Routes (`/ai`)
*All AI routes require the `ai` context which triggers heavier rate-limiting rules.*

* **`POST /ai/generate`**
  * **Description:** Initiates generative AI processes.
  * **Payload:** JSON request body.
  * **Success Response:** `200 OK` (e.g., `{ "ok": true }`)

* **`POST /ai/summarise`**
  * **Description:** Summarizes a provided piece of text.
  * **Payload:** JSON request body.
  * **Success Response:** `200 OK` (e.g., `{ "ok": true }`)

### 2. Data Retrieval Routes (`/data`)
*All data routes require the `read` context which allows higher volumes of light traffic.*

* **`GET /data/list`**
  * **Description:** Lists catalog resources.
  * **Success Response:** `200 OK` (e.g., `{ "ok": true }`)

* **`GET /data/export`**
  * **Description:** Prepares and exports database objects.
  * **Success Response:** `200 OK` (e.g., `{ "ok": true }`)

---

##  Installation & Local Setup

Get the server up and running on your local machine in three quick steps:

### 1. Clone & Navigate
If you haven't already, navigate to the submission workspace directory:
```bash
cd yash_Nestack_Submission
```

### 2. Install Dependencies
Install Express.js (v5) and package configurations:
```bash
npm install
```

### 3. Launch the Server
Start the Express server using the node runtime:
```bash
npm start
```
*You should see the output:*  
`Server is running on port 3000`

---

##  Headers & Responses

### Successful Requests
Upon every successful request, the middleware intercepts the response to inject RFC-compliant rate limit telemetry:

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 4
X-RateLimit-Reset: 58
```

### Rate-Limited Requests (Error 429)
When a client breaks the threshold, the middleware immediately drops the connection and returns:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json; charset=utf-8
```
```json
{
  "error": "rate_limit_exceeded",
  "limit": 5,
  "window_seconds": 60,
  "retry_after_seconds": 54
}
```

---

##  Testing & Verification Guide

You can easily verify the rate limiter behavior using standard HTTP tools like `curl` (Git Bash, macOS, Linux) or Powershell:

### Testing Free Tier Limits (AI Endpoint: `/ai/generate`)
Run this loop in your terminal to hit the limit of **5 requests per minute**:

#### Using `curl` (Bash/Linux/Git Bash):
```bash
for i in {1..6}; do
  echo "Request #$i:"
  curl -i -X POST http://localhost:3000/ai/generate -H "Content-Type: application/json"
  echo -e "\n------------------------------------"
done
```

#### Using PowerShell:
```powershell
for ($i=1; $i -le 6; $i++) {
    Write-Host "Request #$i"
    Invoke-RestMethod -Uri "http://localhost:3000/ai/generate" -Method Post
}
```

*Note: On the 6th request, you will receive a `429 Too Many Requests` error with instructions on when to retry.*

---

### Testing Paid Tier Limits (AI Endpoint: `/ai/generate`)
By adding the custom header `"x-user-tier: paid"`, the client gains an upgraded capacity of **30 requests per minute**:

```bash
curl -i -X POST http://localhost:3000/ai/generate \
  -H "x-user-tier: paid" \
  -H "Content-Type: application/json"
```

---

### Testing Standard Database Reads (`/data/list`)
Reads are lightweight, giving free tier users **30 requests** and paid tier users **100 requests**:

```bash
# Free Tier (default)
curl -i http://localhost:3000/data/list

# Paid Tier
curl -i -H "x-user-tier: paid" http://localhost:3000/data/list
```

---

##  Implementation Insights

1. Window Reset Strategy: Uses a **sliding window logic** with standard absolute subtraction (`currentTime - windowStart`) that automatically clears and restarts user counters once the active window expires.
2. **Context Binding**: Registers route-specific Express controllers using `endpointType("type")` middleware to bind structural sensitivity information (`ai` or `read`) *before* executing rate checks.
3. **No Database Dependencies**: Built entirely in-memory using an optimized Node.js `global` reference map context to secure blistering execution speeds (sub-millisecond latency overhead).
