# NextServiceStation2 Guide

## Commands
- Server: `go run main.go` - starts the backend API server
- Frontend: `cd web/nss-fe2 && npm run dev` - starts the React frontend
- Database Reset: `./resetdb.sh` - resets the PostgreSQL database
- Docker: `docker-compose up` - starts all services with Docker

## Code Style

### Go
- Error handling: Always check errors and return them up the call stack
- Naming: Use camelCase for variables, PascalCase for exported functions
- Functions: Keep functions small and focused on a single responsibility
- SQL: Use parameterized queries to prevent SQL injection
- PostGIS: Use appropriate spatial indices for performance

### TypeScript/React
- Types: Use explicit types rather than `any`
- Components: Create small, reusable React components
- Hooks: Prefer hooks over class components
- State: Keep state as local as possible
- Styling: Use Tailwind classes for styling
- API calls: Centralize API call logic and handle errors consistently