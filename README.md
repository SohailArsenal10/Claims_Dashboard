# Claims Workbench - ProtectYou Insurance

A fullstack Claims Workbench application for ProtectYou Insurance, built as a take-home assessment for Chubb Engineering Center of Innovation (CECI).

## Overview

This application provides a unified interface for claims adjusters to manage their caseload, review claim details, update claim status, and track claim events. The system is designed for motor and property claims across six markets.

## Technology Stack

### Backend
- **Framework**: ASP.NET Core Web API (.NET 10)
- **ORM**: Entity Framework Core 10.0.0
- **Database**: SQLite (file-based, no server required)
- **API Documentation**: OpenAPI/Swagger

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite (modern, fast dev server)
- **Routing**: React Router
- **State Management**: React Context API
- **Styling**: Tailwind CSS
- **HTTP Client**: Axios

## Architecture Decisions

### Monolithic Backend
**Decision**: Single monolithic backend service instead of microservices.

**Rationale**:
- Single domain (insurance claims) with tightly coupled entities
- Simpler for local execution - assessment team can run without complex infrastructure
- Time constraints (2-3 hour target) - microservices add unnecessary complexity
- Well-structured monolith can be split into microservices later if needed (modular monolith pattern)
- Demonstrates good judgment in choosing appropriate architecture for the scope

### React with Vite (not Create React App)
**Decision**: Used Vite instead of deprecated Create React App.

**Rationale**:
- Vite is modern, actively maintained (CRA is in maintenance mode)
- 10-100x faster dev server with esbuild and native ES modules
- First-class TypeScript support out of the box
- Simpler configuration vs CRA's hidden webpack config
- Shows current knowledge of React ecosystem best practices
- Better build output with tree-shaking and smaller bundles

### SQLite Database
**Decision**: SQLite instead of SQL Server or PostgreSQL.

**Rationale**:
- No server installation needed - perfect for local development
- Single file database (claims.db) - easy to copy and run
- Works seamlessly with Entity Framework Core
- Assessment team can clone repo and run immediately - no infrastructure setup
- Ideal for assessment scenarios and local development

### Context API for State Management
**Decision**: React Context API instead of Redux.

**Rationale**:
- Simpler for this scope - no need for Redux boilerplate
- Built into React - no additional dependencies
- Sufficient for claims dashboard state management
- Can migrate to Redux if state complexity grows

### REST API (not GraphQL)
**Decision**: REST API following patterns from Fulfillment Digital Hub.

**Rationale**:
- Consistent with existing FDH architecture (OOELandscape uses REST)
- Simpler to implement and debug for assessment scope
- Standard HTTP methods with clear semantics
- Easy to test with curl/Postman
- GraphQL would be overkill for this CRUD-focused application

## Domain Model

### Core Entities

#### Claim
- Core entity representing an insurance claim
- Links to Policy, Claimants, Events, and Documents
- Tracks status, type, financial information, and assignment

#### Policy
- Insurance policy with coverage details
- Links to multiple Claims
- Tracks policy holder, coverage limits, market, and active status

#### Claimant
- People involved in a claim (policy holder, driver, witness, etc.)
- Links to a single Claim
- Tracks contact information and role

#### ClaimEvent
- Audit trail for claim lifecycle
- Tracks status changes, submissions, investigations
- Links to a single Claim
- Auto-created on status changes

#### Document
- Document attachments for claims
- Links to a single Claim
- Tracks file metadata and document type

## API Endpoints

### Claims
- `GET /api/claims` - List all claims (with optional filters: status, assignedTo, policyId)
- `GET /api/claims/{id}` - Get single claim by ID
- `POST /api/claims` - Create new claim
- `PUT /api/claims/{id}` - Update claim
- `DELETE /api/claims/{id}` - Delete claim

### Policies
- `GET /api/policies` - List all policies (with optional filters: market, isActive)
- `GET /api/policies/{id}` - Get single policy by ID
- `POST /api/policies` - Create new policy
- `PUT /api/policies/{id}` - Update policy
- `DELETE /api/policies/{id}` - Delete policy (validates no associated claims)

## How to Run Locally

### Prerequisites
- .NET 10 SDK
- Node.js 18+ and npm
- Git

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Restore dependencies:
```bash
dotnet restore
```

3. Run the application:
```bash
dotnet run
```

The backend will start on `http://localhost:5296`

- SQLite database (claims.db) is auto-created on first run
- Seed data is automatically populated (3 policies, 3 claims with claimants and events)
- OpenAPI documentation available at `http://localhost:5296/openapi/v1.json`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

The frontend will start on `http://localhost:5173`

### Running Both Applications

Open two terminal windows:

**Terminal 1 (Backend):**
```bash
cd backend
dotnet run
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npm run dev
```

Then open `http://localhost:5173` in your browser.

## Features Implemented

### Claims Dashboard
- Table view of all claims
- Filter by status (Submitted, Under Review, Investigation, Approved, Rejected, Settled, Closed)
- Filter by assigned adjuster
- Color-coded status badges
- View claim details
- Delete claims
- Create new claim button

### Claim Detail View
- Comprehensive claim information display
- Edit mode for updating claim details
- Sections:
  - Claim Information (status, type, dates, description)
  - Financial Information (estimated loss, reserved amount, assignment)
  - Policy Information (policy number, policy holder)
  - Statistics (claimant count, document count)
  - Timestamps (created at, updated at)
- Status dropdown with automatic event logging

### Create Claim Form
- Policy selection from active policies
- Claim type selection (Motor, Property, Liability, Other)
- Incident date picker
- Estimated loss input
- Description textarea
- Assigned to field
- Claimants management:
  - Add multiple claimants
  - Claimant role selection (Policy Holder, Driver, Passenger, Third Party, Witness)
  - Contact information (email, phone, address)
  - Remove claimants

### Data Seeding
The application automatically seeds the database with sample data on first run:
- 3 Policies (Motor and Property types across US, UK, CA markets)
- 3 Claims with various statuses (Under Review, Investigation, Approved)
- Associated Claimants and Claim Events

## Known Gaps and Future Enhancements

### What Was Prioritized
- Core CRUD operations for claims and policies
- Claims dashboard with filtering
- Claim detail view with editing
- Claim creation with claimants
- Audit trail via claim events
- Responsive UI with Tailwind CSS

### What Would Be Tackled With More Time

1. **Document Management**
   - File upload functionality for documents
   - Document preview and download
   - Document type validation

2. **Advanced Filtering and Search**
   - Full-text search across claims
   - Date range filtering
   - Multi-select filters
   - Saved filter presets

3. **Claim Workflow Automation**
   - Status transition rules (e.g., cannot go from Submitted to Closed without Approval)
   - Automatic assignment based on workload
   - SLA tracking and alerts

4. **Reporting and Analytics**
   - Claims by status distribution chart
   - Financial exposure dashboard
   - Adjuster workload metrics
   - Export to CSV/Excel

5. **Enhanced Validation**
   - Server-side validation with detailed error messages
   - Client-side form validation with real-time feedback
   - Business rule validation (e.g., incident date cannot be in future)

6. **Authentication and Authorization**
   - User authentication (JWT or OAuth)
   - Role-based access control
   - Audit logging for all user actions

7. **Real-time Updates**
   - SignalR for real-time claim status updates
   - Live dashboard refresh when claims are modified

8. **Microservice Decomposition**
   - Split into separate services (Claims, Policies, Documents)
   - API Gateway for routing
   - Service discovery and load balancing

9. **Testing**
   - Unit tests for backend controllers and services
   - Integration tests for API endpoints
   - Component tests for React components
   - E2E tests with Playwright or Cypress

10. **Deployment Pipeline**
    - Docker containerization
    - CI/CD pipeline (GitLab CI or GitHub Actions)
    - Environment-specific configurations
    - Database migrations instead of EnsureCreated

## Project Structure

```
claims-workbench/
├── backend/
│   ├── Controllers/          # API controllers
│   ├── Data/                 # DbContext and database seeding
│   ├── DTOs/                 # Data transfer objects
│   ├── Models/               # Domain entities
│   ├── Properties/           # Launch settings
│   ├── appsettings.json      # Configuration
│   ├── Program.cs            # Application entry point
│   └── ClaimsWorkbench.Api.csproj
├── frontend/
│   ├── src/
│   │   ├── contexts/         # React Context for state management
│   │   ├── pages/            # Page components
│   │   ├── services/         # API client
│   │   ├── App.tsx           # Main app with routing
│   │   └── main.tsx          # Entry point
│   ├── package.json
│   ├── tailwind.config.js    # Tailwind configuration
│   └── vite.config.ts
├── AI_WORKING_JOURNAL.md     # AI interaction log
└── README.md                 # This file
```

## Assessment Submission

This project was developed as a take-home assessment for Chubb Engineering Center of Innovation (CECI) for the Fullstack Developer role.

### Time Spent
- Planning & Architecture: ~30 minutes
- Backend Implementation: ~45 minutes
- Frontend Implementation: ~60 minutes
- Integration & Testing: ~30 minutes
- Documentation: ~30 minutes
- **Total: ~3.5 hours**

### Key Design Decisions Documented
- Monolithic vs Microservices architecture
- Vite vs Create React App
- SQLite vs SQL Server/PostgreSQL
- Context API vs Redux
- REST vs GraphQL

### AI Collaboration
All AI interactions are documented in `AI_WORKING_JOURNAL.md`, including:
- Initial architecture discussions
- Technology stack decisions
- Implementation progress
- Issues encountered and resolutions
- Trade-offs considered

## License

This project was created for assessment purposes only.
