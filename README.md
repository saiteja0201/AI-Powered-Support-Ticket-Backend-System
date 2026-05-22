# AI-Powered Support Ticket Backend System

A production-ready, highly optimized, and clean-architecture backend system built in Node.js using TypeScript, Express.js, PostgreSQL (via Prisma), Redis, BullMQ, and Socket.io.

## Key Features

- **Layered Clean Architecture**: Structured in Controller-Service-Repository pattern.
- **AI Categorization & Summary**: Automatically processes tickets asynchronously using Google Gen AI (`gemini-1.5-flash`) or OpenAI (`gpt-4o-mini`) via BullMQ.
- **Real-Time Updates**: Emits status updates, comments, and AI-enrichment events over authenticated Socket.io connections.
- **Robust Job Queues**: Uses BullMQ backed by Redis for offloading CPU-intensive AI processes and email dispatches from the main event loop.
- **Production-Grade Security**: Enforces HTTP safety headers (Helmet), JWT token verification, and Redis-backed rate limiting.

---

## Getting Started

### Prerequisites

Make sure you have [Docker](https://www.docker.com/) and [Docker Compose](https://docs.docker.com/compose/) installed on your machine.

### Running with Docker Compose (Recommended)

1. Clone or copy the project files to your directory.
2. Configure your environment variables in `.env` or edit `docker-compose.yml`. Make sure to provide your API keys:
   - `GEMINI_API_KEY`: API key for Google Gemini Gen AI.
   - `OPENAI_API_KEY` (Optional): Fallback API key for OpenAI.
3. Run the following command to boot the entire stack (PostgreSQL, Redis, and the API):
   ```bash
   docker-compose up --build
   ```
4. The backend will automatically apply migrations and start running on `http://localhost:5000`.

### Running Locally (Development)

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Start PostgreSQL & Redis**:
   Make sure you have PostgreSQL running on port `5432` and Redis on port `6379` (you can run just the databases using docker: `docker run -d --name pg -p 5432:5432 -e POSTGRES_PASSWORD=password postgres:15-alpine` and `docker run -d --name redis -p 6379:6379 redis:7-alpine`).
3. **Configure Environment**:
   Copy `.env.example` to `.env` and fill in details.
4. **Run database migrations & generate client**:
   ```bash
   npx prisma migrate dev --name init
   ```
5. **Start in development mode**:
   ```bash
   npm run dev
   ```

---

## API Endpoints & Reference

All API requests are prefixed with `/api`. Authenticated requests require the header `Authorization: Bearer <JWT_TOKEN>`.

### Authentication Endpoints

#### `POST /api/auth/signup`
Creates a new user.
- **Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "securepassword",
    "role": "USER" // Optional: "USER" (default), "AGENT", "ADMIN"
  }
  ```
- **Response (201)**:
  ```json
  {
    "status": "success",
    "message": "User registered successfully",
    "data": {
      "user": {
        "id": "uuid-here",
        "email": "user@example.com",
        "role": "USER",
        "created_at": "timestamp",
        "updated_at": "timestamp"
      },
      "token": "jwt_token_here"
    }
  }
  ```

#### `POST /api/auth/login`
Authenticates an existing user and returns a token.
- **Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "securepassword"
  }
  ```
- **Response (200)**: Standard response containing the user data and `token`.

---

### Ticket Endpoints

#### `POST /api/tickets` (Protected - Any Role)
Creates a support ticket and queues background AI categorization/summarization.
- **Body**:
  ```json
  {
    "title": "Database connection failing after update",
    "description": "Ever since the system update went live today at 10 AM, my database connection times out constantly.",
    "priority": "HIGH" // Optional: "LOW", "MEDIUM" (default), "HIGH"
  }
  ```
- **Response (210)**: Returns ticket object (with `category` and `summary` initially `null`, pending background processing).

#### `GET /api/tickets` (Protected - Filtered & Paginated)
- **Permissions**: Users see only their own tickets. Admins & Agents see all tickets.
- **Query Params**:
  - `page`: Page index (default: `1`)
  - `limit`: Items per page (default: `10`, max: `100`)
  - `status`: Filter by status (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`)
  - `priority`: Filter by priority (`LOW`, `MEDIUM`, `HIGH`)
  - `category`: Filter by category (e.g. `Technical`, `Billing`)
  - `agentId`: Filter by assigned agent UUID (Admins only)

#### `PATCH /api/tickets/:id/status` (Protected - Owner/Agent/Admin)
Updates a ticket status.
- **Body**:
  ```json
  {
    "status": "IN_PROGRESS"
  }
  ```

#### `PATCH /api/tickets/:id/assign` (Protected - Admin Only)
Assigns a ticket to a support Agent or Admin.
- **Body**:
  ```json
  {
    "agentId": "agent-uuid-here"
  }
  ```

---

### Comment Endpoints

#### `POST /api/tickets/:id/comments` (Protected - Ticket Owner/Agent/Admin)
Appends a reply thread message to a ticket.
- **Body**:
  ```json
  {
    "body": "We are currently investigating the network topology. We'll post updates shortly."
  }
  ```

---

## Real-Time Events (Socket.io)

Clients must connect with a handshake JWT token. They automatically join a private room `user:<userId>`. Admins and agents automatically join the `agents` channel.

| Event Name | Description | Recipient Room(s) |
| :--- | :--- | :--- |
| `ticket:created` | Emitted when a new ticket is submitted. | `user:<userId>`, `agents` |
| `ticket:ai-enriched` | Emitted when AI background workers finalize classification/summaries. | `user:<userId>`, `agents` |
| `ticket:status-updated` | Emitted when the ticket status changes. | `user:<userId>`, `agents` |
| `ticket:assigned` | Emitted when a ticket is assigned to an agent. | `user:<userId>`, `agents` |
| `comment:created` | Emitted when a comment is posted. | `user:<userId>`, `agents` |

---

## Postman Collection Import

Copy the raw JSON below and import it directly into Postman (**File -> Import**):

```json
{
	"info": {
		"_postman_id": "9ea6f9db-6060-449e-8395-5d9c73a6a43e",
		"name": "AI Support Ticket Backend",
		"description": "API collection for the Support Ticket System with AI auto-categorization and Socket.io integration.",
		"schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
	},
	"item": [
		{
			"name": "Auth",
			"item": [
				{
					"name": "User Signup",
					"request": {
						"method": "POST",
						"header": [],
						"body": {
							"mode": "raw",
							"raw": "{\n    \"email\": \"admin@support.com\",\n    \"password\": \"adminpass123\",\n    \"role\": \"ADMIN\"\n}",
							"options": {
								"raw": {
									"language": "json"
								}
							}
						},
						"url": {
							"raw": "{{base_url}}/api/auth/signup",
							"host": [
								"{{base_url}}"
							],
							"path": [
								"api",
								"auth",
								"signup"
							]
						}
					},
					"response": []
				},
				{
					"name": "User Login",
					"event": [
						{
							"listen": "test",
							"script": {
								"exec": [
									"const responseJson = pm.response.json();",
									"if (responseJson.data && responseJson.data.token) {",
									"    pm.environment.set(\"jwt_token\", responseJson.data.token);",
									"}"
								],
								"type": "text/javascript"
							}
						}
					],
					"request": {
						"method": "POST",
						"header": [],
						"body": {
							"mode": "raw",
							"raw": "{\n    \"email\": \"admin@support.com\",\n    \"password\": \"adminpass123\"\n}",
							"options": {
								"raw": {
									"language": "json"
								}
							}
						},
						"url": {
							"raw": "{{base_url}}/api/auth/login",
							"host": [
								"{{base_url}}"
							],
							"path": [
								"api",
								"auth",
								"login"
							]
						}
					},
					"response": []
				}
			]
		},
		{
			"name": "Tickets",
			"item": [
				{
					"name": "Create Ticket",
					"request": {
						"auth": {
							"type": "bearer",
							"bearer": [
								{
									"key": "token",
									"value": "{{jwt_token}}",
									"type": "string"
								}
							]
						},
						"method": "POST",
						"header": [],
						"body": {
							"mode": "raw",
							"raw": "{\n    \"title\": \"Cannot download billing statements\",\n    \"description\": \"Every time I go to the billing tab and hit export PDF, it displays a 500 error code page. Please fix this.\",\n    \"priority\": \"HIGH\"\n}",
							"options": {
								"raw": {
									"language": "json"
								}
							}
						},
						"url": {
							"raw": "{{base_url}}/api/tickets",
							"host": [
								"{{base_url}}"
							],
							"path": [
								"api",
								"tickets"
							]
						}
					},
					"response": []
				},
				{
					"name": "List Tickets",
					"request": {
						"auth": {
							"type": "bearer",
							"bearer": [
								{
									"key": "token",
									"value": "{{jwt_token}}",
									"type": "string"
								}
							]
						},
						"method": "GET",
						"header": [],
						"url": {
							"raw": "{{base_url}}/api/tickets?page=1&limit=10&status=OPEN",
							"host": [
								"{{base_url}}"
							],
							"path": [
								"api",
								"tickets"
							],
							"query": [
								{
									"key": "page",
									"value": "1"
								},
								{
									"key": "limit",
									"value": "10"
								},
								{
									"key": "status",
									"value": "OPEN"
								}
							]
						}
					},
					"response": []
				},
				{
					"name": "Update Ticket Status",
					"request": {
						"auth": {
							"type": "bearer",
							"bearer": [
								{
									"key": "token",
									"value": "{{jwt_token}}",
									"type": "string"
								}
							]
						},
						"method": "PATCH",
						"header": [],
						"body": {
							"mode": "raw",
							"raw": "{\n    \"status\": \"IN_PROGRESS\"\n}",
							"options": {
								"raw": {
									"language": "json"
								}
							}
						},
						"url": {
							"raw": "{{base_url}}/api/tickets/:id/status",
							"host": [
								"{{base_url}}"
							],
							"path": [
								"api",
								"tickets",
								":id",
								"status"
							],
							"variable": [
								{
									"key": "id",
									"value": "ticket-uuid-here"
								}
							]
						}
					},
					"response": []
				},
				{
					"name": "Assign Agent",
					"request": {
						"auth": {
							"type": "bearer",
							"bearer": [
								{
									"key": "token",
									"value": "{{jwt_token}}",
									"type": "string"
								}
							]
						},
						"method": "PATCH",
						"header": [],
						"body": {
							"mode": "raw",
							"raw": "{\n    \"agentId\": \"agent-uuid-here\"\n}",
							"options": {
								"raw": {
									"language": "json"
								}
							}
						},
						"url": {
							"raw": "{{base_url}}/api/tickets/:id/assign",
							"host": [
								"{{base_url}}"
							],
							"path": [
								"api",
								"tickets",
								":id",
								"assign"
							],
							"variable": [
								{
									"key": "id",
									"value": "ticket-uuid-here"
								}
							]
						}
					},
					"response": []
				}
			]
		},
		{
			"name": "Comments",
			"item": [
				{
					"name": "Add Comment",
					"request": {
						"auth": {
							"type": "bearer",
							"bearer": [
								{
									"key": "token",
									"value": "{{jwt_token}}",
									"type": "string"
								}
							]
						},
						"method": "POST",
						"header": [],
						"body": {
							"mode": "raw",
							"raw": "{\n    \"body\": \"This is an automated note from agent investigating billing gateway latency.\"\n}",
							"options": {
								"raw": {
									"language": "json"
								}
							}
						},
						"url": {
							"raw": "{{base_url}}/api/tickets/:id/comments",
							"host": [
								"{{base_url}}"
							],
							"path": [
								"api",
								"tickets",
								":id",
								"comments"
							],
							"variable": [
								{
									"key": "id",
									"value": "ticket-uuid-here"
								}
							]
						}
					},
					"response": []
				}
			]
		}
	],
	"event": [
		{
			"listen": "prerequest",
			"script": {
				"type": "text/javascript",
				"exec": [
					""
				]
			}
		},
		{
			"listen": "test",
			"script": {
				"type": "text/javascript",
				"exec": [
					""
				]
			}
		}
	],
	"variable": [
		{
			"key": "base_url",
			"value": "http://localhost:5000",
			"type": "string"
		}
	]
}
```
