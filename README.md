# School Management Application# School Management Application



This repository contains the Angular frontend for a school management system (project: `school-app`). The frontend integrates with an ASP.NET Core backend API (not included). This README describes the current state of the project and recently added/targeted features such as real-time chat (SignalR) and push/notification integration (Firebase Realtime Database / FCM), plus developer setup and testing notes.A modern, full-stack school management system built with Angular 19 and ASP.NET Core. This repository contains the Angular frontend (project name: `school-app`) and is configured to support client-side rendering and optional server-side rendering (SSR) with an Express server bundle.



## Current project state## 🚀 Features



- Frontend: Angular 19 using Standalone Components and Angular Material for UI.### Core Functionality

- Backend: ASP.NET Core Web API expected at `https://localhost:7208/api` (configure via `src/environments/*`). Backend implementation is not included here.- Student Management: Create, read, update, and delete student records

- Authentication: JWT-based (frontend expects Bearer tokens for API calls).- Class Management: Organize and manage school classes

- Main modules implemented: Admin, Auth, Chat (client side), Classes, Courses, Students, Shared components.- Course Management: Maintain course catalog and descriptions

- New/Planned features in this branch:- User Authentication: Secure JWT-based authentication system

  - Real-time Chat using SignalR (client integration exists; backend signalr hub expected under `/hubs/chat`).- Role-Based Access Control: Three distinct user roles (Admin, Teacher, Student)

  - Notification Service using Firebase Realtime Database and Firebase Cloud Messaging (client-side wiring and service present; Firebase config required).

  - Improved Add-User client behavior to reduce backend validation errors (password casing compatibility, username handling, classId omission, better error logging).### Key Highlights

- Duplicate Prevention: Frontend validation to prevent redundant entries

## New features (detailed)- Advanced Pagination: Configurable page sizes (5, 10, 25, 50 items per page)

- Search & Filter: Real-time search with debouncing and multiple filter options

1) Real-time Chat (SignalR)- Sorting Options: Name-based sorting (A-Z, Z-A)

- Purpose: Allow teachers/students/admin to chat in real time within the app.- Responsive Design: Mobile-friendly Material Design interface

- Current client state:- Confirmation Dialogs: Safe delete operations with confirmation prompts

  - Client-side chat module/components (`src/app/chat`) implemented to connect to a SignalR hub.- Error Handling: Comprehensive error messages and loading states

  - The client expects a SignalR hub endpoint at `${environment.apiUrl.replace('/api','')}/hubs/chat` or `${environment.signalRHubUrl}` if configured.

- Backend expectations (you must provide):## 🛠️ Technology stack

  - A SignalR Hub at `/hubs/chat` that supports standard message events (e.g., `SendMessage`, `ReceiveMessage` or similar).

  - Hub should validate JWT tokens sent in the connection headers or query string.### Frontend

- Testing:- Framework: Angular 19 (Standalone Components)

  - Start backend with the SignalR hub enabled, then run frontend and open two browser windows to `/chat` and exchange messages.- UI Library: Angular Material 19

- State Management: Angular Signals

2) Notifications (Firebase Realtime Database & FCM)- HTTP Client: Angular HttpClient with RxJS

- Purpose: Send push/real-time notifications to clients for events (new messages, announcements, etc.).- Forms: Reactive Forms with Validators

- Client state:- Routing: Angular Router with Guards

  - `src/environments` should include Firebase configuration values (apiKey, authDomain, databaseURL, projectId, messagingSenderId, appId).- Server-Side Rendering (SSR): Optional — project includes an Express server bundle and an SSR serve script

  - There is a notification service that writes notification objects to Firebase Realtime Database and subscribes to updates.

  - FCM token handling is expected in the client (request permission, receive token, send token to backend for association with a user).### Backend

- Backend expectations:- Framework: ASP.NET Core Web API (backend not included in this repo)

  - Backend should accept FCM registration tokens and persist them per-user.- Database: SQL Server (or the database used by your backend)

  - Backend can trigger notifications via Firebase Admin SDK or by writing to the Realtime Database path that clients are subscribed to.- Authentication: JWT Bearer Tokens

- Testing:- Default API Base URL: `https://localhost:7208/api` (configured in `src/environments`)

  - Provide a Firebase project and add its config to `src/environments/environment.ts`.

  - Build and serve the frontend over HTTPS (Firebase messaging requires secure origins).## 📋 Prerequisites

  - Grant notification permissions and watch for incoming messages when events are triggered.

- Node.js (v18 or higher)

3) Add-User improvements- npm (v9 or higher)

- Client-side fixes applied to reduce validation errors when creating student accounts:- Angular CLI (`npm install -g @angular/cli`) — optional but handy for CLI commands

  - Prefer explicit `userName` field from the form, fallback to email local-part only if not set.- .NET 8.0 SDK (to run the backend API locally, if present)

  - Send both `password` and `Password` in the payload for compatibility.- SQL Server (or the DB used by your backend)

  - Omit `classId` when not provided (avoid sending null explicitly).

  - Log outgoing payload and backend error body to the browser console to reveal server validation details.## 🔧 Quick start (Windows cmd)



## Developer setup (Windows cmd)1. Clone the repository



1. Install dependencies```cmd

git clone <repository-url>

```cmdcd school-client

npm install```

```

2. Install dependencies

2. Configure environment

- Update `src/environments/environment.ts` with your API URL and optional SignalR and Firebase settings. Example:```cmd

npm install

```typescript```

export const environment = {

  production: false,3. Configure environment

  apiUrl: 'https://localhost:7208/api',

  // optional: specify full hub url if backend exposes it differentlyThere are environment files under `src/environments/`. Update the `apiUrl` to point to your backend API. Example (development):

  signalRHubUrl: 'https://localhost:7208/hubs/chat',

  firebase: {```typescript

    apiKey: 'YOUR_API_KEY',export const environment = {

    authDomain: 'YOUR_AUTH_DOMAIN',  production: false,

    databaseURL: 'https://your-project.firebaseio.com',  apiUrl: 'https://localhost:7208/api'

    projectId: 'your-project-id',};

    storageBucket: 'your-project.appspot.com',```

    messagingSenderId: '1234567890',

    appId: '1:123:web:abcdef'Note: the repository currently includes `environment.ts` with the API URL. If you use a different environment file for development (for example `environment.development.ts`), update that file instead.

  }

};4. Run the development server (client-side rendering)

```

```cmd

3. Run the frontend (dev server)npm start

:: or

```cmdng serve

npm start```

:: or

ng serveApplication URL: http://localhost:4200/

```

### Optional: Server-side rendering (SSR)

Access: http://localhost:4200/

This project includes an SSR bundle and a script to run it (`serve:ssr:school-app`). To use SSR:

4. Backend (local)

- Run your ASP.NET Core backend (if available) and ensure CORS allows the frontend origin and the SignalR hub is reachable.1. Build the project for production (this produces the `dist/` output)



## How to test real-time features```cmd

npm run build

- SignalR chat```

  - Start backend and frontend.

  - Open two browsers (or an incognito + normal window) and log in as different users.2. Start the SSR server bundle (after a successful build)

  - Navigate to Chat and send messages; they should appear in both windows in real time.

```cmd

- Firebase notificationsnpm run serve:ssr:school-app

  - Ensure the app is served over HTTPS locally (ngrok or setup TLS) or host it on a secure domain.```

  - Allow browser notifications and check the console logs for FCM token registration.

  - Trigger a notification from the backend or by writing to the Realtime Database path the client listens to.The SSR server entrypoint is `dist/school-app/server/server.mjs`. If you have custom server build steps (for example, separate server build targets), run those before serving.



## Notes and caveats## � API Endpoints (backend)



- Backend required: This frontend expects an ASP.NET Core API with certain endpoints and behaviours (SignalR hub, create-student-account endpoint, FCM token endpoints). If you don't have the backend, many features can be mocked or tested with lightweight servers.The frontend expects an API with the following endpoints (adjust to your backend implementation):

- HTTPS requirement: FCM (browser push) requires a secure origin. Use `ngrok` or local HTTPS to test push notifications locally.

- Security: When adding Firebase config, treat server keys and admin SDK credentials carefully; do not commit admin credentials to the client repo.- Authentication

  - POST /api/Auth/login

## Next steps / roadmap  - POST /api/Auth/register

- Implement server-side SignalR hub (if not present) with proper JWT authentication.  - GET /api/Auth/currentuser

- Add E2E tests for chat and notification flows.

- Add server-side validation message mapping so the client can surface field-specific errors.- Students

  - GET /api/Students

## Contributing  - GET /api/Students/{id}

  - POST /api/Students/add

Fork, branch, and open a PR. Please include tests for new behaviours.  - PUT /api/Students/{id}

  - DELETE /api/Students/{id}

---

- Classes

If you want, I can also generate a short CHANGELOG.md summarizing the recent commits and features that should be included in release notes.  - GET /api/Classes

  - GET /api/Classes/{id}
  - POST /api/Classes/add
  - PUT /api/Classes/{id}
  - DELETE /api/Classes/{id}

- Courses
  - GET /api/Courses
  - GET /api/Courses/{id}
  - POST /api/Courses/add
  - PUT /api/Courses/{id}
  - DELETE /api/Courses/{id}

## 🧪 Development tasks

Run development server (client-side rendering)

```cmd
npm start
```

Build for production

```cmd
npm run build
```

Start SSR server (if you produced an SSR build)

```cmd
npm run serve:ssr:school-app
```

Run tests

```cmd
npm test
:: or
ng test
```

Code scaffolding (Angular CLI)

```cmd
ng generate component component-name
ng generate service service-name
ng generate module module-name
```

## 🐛 Known issues

1. Backend Response Format: The backend occasionally returns plain text errors instead of JSON, which may cause parsing errors. The frontend handles this with try/catch where appropriate.

2. Large Datasets: When checking for duplicates, the client may request a large page size. For very large databases (100k+ records) prefer server-side duplicate validation.

## 📝 Best practices

- Follow the Angular style guide
- Prefer standalone components where possible
- Use TypeScript strict mode
- Use Angular Signals for reactive state
- Debounce search inputs and lazy-load heavy modules

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m "Add some AmazingFeature"`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👥 Authors

- Your Name - Initial work

## 🙏 Acknowledgments

- Angular Team for the framework
- Angular Material for UI components
- The open-source community

## 📞 Support

For support, email dev.mohamed104saber@gmail.com or create an issue in the repository.

---

Built with ❤️ using Angular and ASP.NET Core
