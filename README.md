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
- `GET /api/claims` - List all claims (with optional filters: status, assignedTo, policyId, type)
- `GET /api/claims/{id}` - Get single claim by ID
- `POST /api/claims` - Create new claim
- `PUT /api/claims/{id}` - Update claim
- `DELETE /api/claims/{id}` - Delete claim
- `POST /api/claims/{id}/documents` - Upload document to claim
- `GET /api/claims/{id}/documents` - List documents for a claim
- `GET /api/claims/documents/{id}/download` - Download document
- `DELETE /api/claims/documents/{id}` - Delete document

### Policies
- `GET /api/policies` - List all policies (with optional filters: market, isActive)
- `GET /api/policies/{id}` - Get single policy by ID
- `POST /api/policies` - Create new policy
- `PUT /api/policies/{id}` - Update policy
- `DELETE /api/policies/{id}` - Delete policy (soft delete if has claims)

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

## Deployment Options

If you need to run this application on a system without .NET SDK or Node.js, use the deployment package.

### Deployment Package

A deployment package is available in the `deploy/` folder that includes:

**Option 1: Self-Contained Backend Executable**
- Backend compiled as a Windows executable (`ClaimsWorkbench.Api.exe`)
- Includes all .NET dependencies - no SDK installation required
- Simply double-click to run
- Located in `deploy/backend/`

**Option 2: Pre-Built Frontend Static Files**
- Frontend built as static HTML/CSS/JS files
- Can be served by any web server (IIS, nginx, Apache, Python http.server, etc.)
- Located in `deploy/frontend/`

**Option 3: Setup Script**
- `start.bat` script to automate backend startup
- Provides instructions for starting the frontend with various web servers
- Located in `deploy/start.bat`

### How to Use Deployment Package

1. **Extract or copy the `deploy/` folder** to the target system
2. **Run the backend:**
   - Double-click `start.bat` (recommended)
   - Or double-click `backend/ClaimsWorkbench.Api.exe`
   - Backend starts on `http://localhost:5296`
3. **Start a web server for the frontend:**
   - Python: `cd frontend && python -m http.server 8080`
   - Node.js: `cd frontend && npx serve -s . -p 8080`
   - IIS: Create a website pointing to `frontend` folder
4. **Open your browser** and navigate to the frontend URL

For detailed instructions, see `deploy/README.md`.

### Docker Image (Future Enhancement)

For containerized deployment, Docker images can be created. This is not currently implemented but is documented in OUTOFSCOPE.md as a future enhancement for production deployment.

## Features Implemented

### Claims Dashboard
- Table view of all claims with pagination (10, 25, 50, 100 per page)
- Filter by status (Submitted, Under Review, Investigation, Approved, Rejected, Settled, Closed)
- Filter by assigned adjuster (case-insensitive partial match with trimming)
- Filter by policy (dropdown selection)
- Filter by type (Motor, Property, Liability)
- Color-coded status badges
- View claim details
- Delete claims
- Create new claim button
- View Policies button to navigate to policy management
- Quick Start Guide (accessible via Help button)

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
- Status transition validation (prevents invalid workflow changes)
- Document upload (only visible in edit mode):
  - File size validation (10MB per file, 50MB total per claim)
  - File type validation (PDF, images, documents)
  - Description and document type fields
  - Document list with download and delete buttons
  - Image preview for JPG/PNG files
- Real-time status refresh after save

### Create Claim Form
- Policy selection from active policies
- Claim type selection (Motor, Property, Liability, Other)
- Incident date picker (validates not in future)
- Reported date picker (validates not before incident date)
- Estimated loss input (validates not negative, not exceeding coverage)
- Description textarea
- Assigned to field
- Claimants management:
  - Add multiple claimants
  - Claimant role selection (Policy Holder, Driver, Passenger, Third Party, Witness)
  - Contact information (email, phone, address)
  - Remove claimants
- Server-side validation with specific error messages

### Policy Management
- Policies Dashboard with table view of all policies
- Policy Detail page with view, edit, and delete functionality
- Policy information display:
  - Policy Number
  - Policy Holder Name
  - Type (Motor, Property, Liability)
  - Market (US, UK, CA, etc.)
  - Coverage Limit
  - Effective Date and Expiration Date
  - Status (Active/Inactive) with badges
  - Claims count
- Edit mode for updating policy details
- Soft delete for policies with associated claims (30-day scheduled deletion)
- Hard delete for policies without claims
- Navigation between claims and policies

### API Error Handling
- Retry logic for POST calls (3 attempts with exponential backoff)
- Circuit breaker for POST calls (60-second timeout)
- User-friendly error messages extracted from backend response
- Error state in context with global error display

### Empty State Handling
- Empty state with emoji icon and helpful message
- "Create Your First Claim" button
- "Import Sample Data" button with confirmation dialog
- Quick Start Guide with 10-step instructions
- Quick Start Guide only shown when claims exist (Help button)

### Data Seeding
The application automatically seeds the database with sample data on first run:
- 3 Policies (Motor Policy - US, Property Policy - UK, Motor Policy - CA)
- 100 Claims with various statuses for pagination demonstration
- Associated Claimants and Claim Events
- Generic policy names for demo purposes

## Known Gaps and Future Enhancements

### What Was Prioritized
- ✅ Core CRUD operations for claims and policies
- ✅ Claims dashboard with filtering (Status, Assigned To, Policy, Type)
- ✅ Claim detail view with editing and real-time refresh
- ✅ Claim creation with claimants
- ✅ Audit trail via claim events
- ✅ Status transition validation
- ✅ Document upload with validation (size, type)
- ✅ Pagination with configurable page size
- ✅ Policy management (view, edit, delete)
- ✅ API error handling (retry logic, circuit breaker)
- ✅ Empty state handling with sample data import
- ✅ Responsive UI with Tailwind CSS
- ✅ Server-side validation with specific error messages
- ✅ Data validation (future dates, financial limits)

### What Would Be Tackled With More Time

1. **Advanced Filtering and Search**
   - Full-text search across claims (currently has basic filters)
   - Date range filtering (currently has single-select filters)
   - Multi-select filters (currently has single-select)
   - Saved filter presets

2. **Claim Workflow Automation**
   - SLA tracking and alerts
   - Automatic assignment based on workload
   - Email notifications for status changes

3. **Reporting and Analytics**
   - Claims by status distribution chart
   - Financial exposure dashboard
   - Adjuster workload metrics
   - Export to CSV/Excel

4. **Authentication and Authorization**
   - User authentication (JWT or OAuth)
   - Role-based access control (default Admin for this assessment)
   - Audit logging for all user actions
   - See OUTOFSCOPE.md for details

5. **Real-time Updates**
   - SignalR for real-time claim status updates
   - Live dashboard refresh when claims are modified

6. **Microservice Decomposition**
   - Split into separate services (Claims, Policies, Documents)
   - API Gateway for routing
   - Service discovery and load balancing

7. **Testing**
   - Unit tests for backend controllers and services (UNIT_TESTS_REFERENCE.md provides test cases)
   - Integration tests for API endpoints
   - Component tests for React components
   - E2E tests with Playwright or Cypress

8. **Deployment Pipeline**
   - Docker containerization
   - CI/CD pipeline (GitLab CI or GitHub Actions)
   - Environment-specific configurations
   - Database migrations instead of EnsureCreated

9. **File Storage (Production)**
   - Cloud Storage (Azure Blob Storage, S3) instead of local files
   - Malware scanning integration
   - CDN integration for faster delivery
   - File encryption at rest and in transit
   - See OUTOFSCOPE.md for details

10. **Monitoring**
    - Application Insights, Splunk, or Dynatrace integration
    - Error logging to monitoring system
    - Performance tracking
    - See OUTOFSCOPE.md for details

## Project Structure

```
claims-workbench/
├── backend/
│   ├── Controllers/          # API controllers
│   │   ├── ClaimsController.cs
│   │   └── PoliciesController.cs
│   ├── Data/                 # DbContext and database seeding
│   │   ├── ClaimsDbContext.cs
│   │   └── DbSeeder.cs
│   ├── DTOs/                 # Data transfer objects
│   │   ├── ClaimDto.cs
│   │   └── PolicyDto.cs
│   ├── Models/               # Domain entities
│   │   ├── Claim.cs
│   │   ├── Claimant.cs
│   │   ├── ClaimEvent.cs
│   │   ├── Document.cs
│   │   └── Policy.cs
│   ├── Properties/           # Launch settings
│   ├── uploads/             # Local file storage for documents
│   ├── appsettings.json      # Configuration
│   ├── Program.cs            # Application entry point
│   └── ClaimsWorkbench.Api.csproj
├── frontend/
│   ├── src/
│   │   ├── contexts/         # React Context for state management
│   │   │   └── ClaimsContext.tsx
│   │   ├── pages/            # Page components
│   │   │   ├── ClaimsDashboard.tsx
│   │   │   ├── ClaimDetail.tsx
│   │   │   ├── CreateClaim.tsx
│   │   │   ├── PoliciesDashboard.tsx
│   │   │   └── PolicyDetail.tsx
│   │   ├── services/         # API client
│   │   │   └── api.ts
│   │   ├── App.tsx           # Main app with routing
│   │   └── main.tsx          # Entry point
│   ├── package.json
│   ├── tailwind.config.js    # Tailwind configuration
│   └── vite.config.ts
├── AI_WORKING_JOURNAL.md     # AI interaction log
├── EDGECASES.md              # Edge cases and design decisions
├── OUTOFSCOPE.md             # Features out of scope for assessment
├── UNIT_TESTS_REFERENCE.md   # Unit test cases reference
└── README.md                 # This file
```

## Assessment Submission

This project was developed as a take-home assessment for Chubb Engineering Center of Innovation (CECI) for the Fullstack Developer role.

### Key Design Decisions Documented
- Monolithic vs Microservices architecture
- Vite vs Create React App
- SQLite vs SQL Server/PostgreSQL
- Context API vs Redux
- REST vs GraphQL
- Hardcoded vs Dynamic column filtering (EDGECASES.md)
- File naming strategies for document upload (EDGECASES.md)

### Documentation
- **README.md** - Project overview, setup, and features
- **EDGECASES.md** - Edge cases, design decisions, and production considerations
- **OUTOFSCOPE.md** - Features out of scope for assessment (Authentication, Monitoring, etc.)
- **UNIT_TESTS_REFERENCE.md** - Comprehensive unit test cases reference
- **AI_WORKING_JOURNAL.md** - AI interaction log with implementation progress

### AI Collaboration
All AI interactions are documented in `AI_WORKING_JOURNAL.md`, including:
- Initial architecture discussions
- Technology stack decisions
- Implementation progress (Phase 1, 2, 3)
- Issues encountered and resolutions
- Trade-offs considered

### Implemented Features Summary
**Phase 1: Core Functionality**
- CRUD operations for claims and policies
- Status transition validation
- Data validation (future dates, financial limits)
- Soft delete for policies with claims
- Audit trail via claim events

**Phase 2: API Error Handling & Empty State**
- Retry logic for POST calls
- Circuit breaker for POST calls
- User-friendly error messages
- Empty state with sample data import
- Quick Start Guide

**Phase 3: Document Upload, Pagination, Filtering**
- Document upload with validation (10MB per file, 50MB total)
- Pagination (10, 25, 50, 100 per page)
- Basic filtering (Status, Assigned To, Policy, Type)
- Policy management UI
- File naming strategy documentation

**Additional Features**
- Policy detail page with view/edit/delete
- Real-time status refresh after save
- Document upload only in edit mode
- Generic policy names for demo
- CORS configuration for pagination headers

## License

This project was created for assessment purposes only.
