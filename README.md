# CareerTrack – Job Application Management System

CareerTrack is a full-stack MERN application designed to help job seekers organize, manage, and track their job applications throughout the recruitment process.

Instead of maintaining job application details across spreadsheets or multiple platforms, users can manage their applications, monitor recruitment progress, track interviews, and view application statistics from one centralized dashboard.

## Live Demonstration

- **Live Application:** https://careertrack-liard.vercel.app
- **Backend Health Check:** https://careertrack-api-eedo.onrender.com/api/health
- **GitHub Repository:** https://github.com/mohamedayup/careertrack

## 1. Features and Functionality

### Authentication and Account Management
- User registration and login.
- JWT-based authentication using HttpOnly cookies.
- Password hashing using bcrypt.
- Protected API routes.
- CSRF protection for state-changing requests.
- Profile information editing.
- Password changing functionality.

### Job Application Management
- Create, view, update, and delete job applications.
- Store company names, job titles, locations, job types, application dates, and job URLs.
- Track application statuses:
  - Applied
  - Interview
  - Assessment
  - Offer
  - Rejected
  - Withdrawn
- Add notes and interview dates.
- Search and filter applications.
- Sort and paginate application records.

### Dashboard
- View application statistics.
- Monitor application progress.
- View recent applications.
- Visualize application status distribution.
- Track upcoming interviews.
- View interview countdowns.

### Application Pipeline
- Kanban-style application tracking.
- Organize applications according to their current status.
- Update application status through the pipeline.

### Application Calendar
- Monthly calendar view.
- View application dates and interview dates.
- Navigate between months.
- Open application details from calendar events.

### Application Details and Activity History
- View individual application information.
- Edit and delete applications.
- View notes and application activity history.

### Profile and Settings
- View account information.
- Update profile name.
- Change account password.
- View application statistics.

## 2. Technologies Used

| Technology | Purpose |
|---|---|
| MongoDB | Database |
| Express.js | Backend framework |
| React.js | Frontend library |
| Node.js | Server-side JavaScript runtime |
| Mongoose | MongoDB object modelling |
| Vite | Frontend development and build tool |
| JWT | Authentication |
| bcrypt | Password hashing |
| Recharts | Dashboard charts |
| CSS3 | Styling and responsive interface |
| Fetch API | Frontend-backend communication |

## 3. Application Architecture

CareerTrack follows a client-server architecture using the MERN stack.

### Frontend – React.js

Location: `client/`

The React application handles the user interface, application workflows, dashboard, calendar, pipeline, and profile settings.

Important files:
- `src/App.jsx` – Main application interface and application-level logic.
- `src/App.css` – Application styling.
- `src/index.css` – Global styling.
- `src/main.jsx` – Frontend entry point.
- `src/services/api.js` – API communication and HTTP request handling.

### Backend – Node.js and Express.js

Location: `server/`

The backend provides REST APIs, authentication, validation, database operations, and error handling.

Backend structure:

```text
server/
├── src/
│   ├── config/
│   │   ├── auth.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── applicationController.js
│   │   ├── authController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── authenticate.js
│   │   ├── csrfProtection.js
│   │   ├── errorHandler.js
│   │   ├── originValidation.js
│   │   ├── rateLimit.js
│   │   ├── validateApplication.js
│   │   └── validateAuth.js
│   ├── models/
│   │   ├── Application.js
│   │   └── User.js
│   ├── routes/
│   │   ├── applicationRoutes.js
│   │   ├── authRoutes.js
│   │   └── userRoutes.js
│   ├── services/
│   │   ├── applicationService.js
│   │   └── authService.js
│   ├── utils/
│   │   ├── authCookie.js
│   │   ├── authToken.js
│   │   ├── csrfToken.js
│   │   └── httpError.js
│   ├── app.js
│   └── server.js
└── package.json
```

### Database – MongoDB

CareerTrack uses MongoDB with Mongoose.

The application uses two primary data models:

- **User:** Stores account information and securely hashed passwords.
- **Application:** Stores job application information, user ownership, application status, notes, interview dates, and activity history.

Application records are associated with their respective users.

### Application Request Flow

```text
React Frontend
      |
      | HTTP Requests
      v
Express REST API
      |
      v
Middleware
(Authentication, CSRF, Validation)
      |
      v
Controllers
      |
      v
Services
      |
      v
Mongoose Models
      |
      v
MongoDB Database
```

## 4. Project Installation

### Prerequisites

Install the following before running CareerTrack:

- Node.js and npm
- MongoDB Community Server or a MongoDB Atlas account
- Git
- A code editor such as Visual Studio Code

### Clone the Repository

```bash
git clone https://github.com/mohamedayup/careertrack.git

cd careertrack
```

### Backend Setup

Navigate to the backend:

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory using `.env.example` as the reference.

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/careertrack
NODE_ENV=development
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

For MongoDB Atlas, replace the local MongoDB URI with your own Atlas connection string.

Use a strong, private JWT secret. Never commit your real `.env` file.

### Frontend Setup

Open another terminal from the project root:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` directory:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

## 5. Running the Application

Start the backend first.

**Terminal 1 – Backend**

```bash
cd server
npm start
```

The backend runs at:

`http://localhost:5000`

**Terminal 2 – Frontend**

```bash
cd client
npm run dev
```

The frontend runs at:

`http://localhost:5173`

Open the frontend URL in your browser.

Make sure MongoDB is running and both environment files are configured correctly.

## 6. Testing and Validation

The application has undergone manual development and workflow verification.

Verified areas include:

- Backend server startup and MongoDB connection.
- Backend health endpoint.
- Authentication and protected route behavior.
- Job application creation, viewing, editing, and deletion.
- Application search, filtering, and pagination.
- Dashboard statistics.
- Application pipeline.
- Calendar navigation and application details.
- Profile editing and password changing.
- Frontend production build.

### Build the Frontend

```bash
cd client
npm run build
```

### Testing Limitations

The backend package currently contains a placeholder test script. A complete automated backend test suite has not yet been implemented.

Some security scenarios, including cross-user ownership isolation, still require additional automated verification.

Manual testing should not be interpreted as complete automated test coverage.

## 7. Application Screenshots

The following screenshots demonstrate the main features and user interface of CareerTrack.

### Dashboard
![CareerTrack Dashboard](screenshots/Application-UI/dashboard.png)

### Application Management
![Application Management](screenshots/Application-UI/applications.png)

### Application Pipeline
![Application Pipeline](screenshots/Application-UI/pipeline.png)

### Calendar
![Application Calendar](screenshots/Application-UI/calendar.png)

### Application Details
![Application Details](screenshots/Application-UI/application-details.png)


## 8. AI Development Experience – Code0

As required by the Frigga Cloud Labs assessment, the Code0 VS Code extension was used during the development process.

Code0 assisted with understanding the application requirements, backend configuration, database modelling, Express application setup, and authentication implementation.

AI-generated suggestions and implementations were reviewed and independently verified through code inspection, development commands, application workflows, and debugging.

Development continued manually when the Code0 usage allowance ended. Subsequent work was completed with assistance from ChatGPT and direct development in Visual Studio Code.

The development activities below distinguish the documented Code0-assisted work from subsequent manual development.

## 9. Code0 Development Activities

Five Code0 development activities are documented in:

[Code0 Development Activities](documentation/Code0-Development-Activities.md)

The activities are:

1. **MongoDB Connection Configuration** – Database connection setup and configuration.
2. **User and Application Mongoose Models** – Database model structure and schema implementation.
3. **Express Application Setup, Server Startup, and Centralized Error Handling** – Backend application setup and error handling.
4. **Authentication Foundation** – Initial authentication implementation.
5. **Authenticated Sessions and User Profile Endpoint** – Authenticated session handling and user profile functionality.

### Code0 Development Evidence

The following screenshots provide visual evidence of the Code0-assisted development activities carried out during the first two phases of CareerTrack.

### Phase 1 – Initial Project Setup

The following screenshots document the initial project setup and Code0-assisted implementation.

![Phase 1 Screenshot 1](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20101510.png)

![Phase 1 Screenshot 2](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20101534.png)

![Phase 1 Screenshot 3](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20101552.png)

![Phase 1 Screenshot 4](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20101606.png)

![Phase 1 Screenshot 5](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20101621.png)

![Phase 1 Screenshot 6](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20101634.png)

![Phase 1 Screenshot 7](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20101641.png)

![Phase 1 Screenshot 8](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20102447.png)

![Phase 1 Screenshot 9](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20102458.png)

![Phase 1 Screenshot 10](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20102513.png)

![Phase 1 Screenshot 11](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20102526.png)

![Phase 1 Screenshot 12](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20102540.png)

![Phase 1 Screenshot 13](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20102555.png)

![Phase 1 Screenshot 14](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20102607.png)

![Phase 1 Screenshot 15](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20102623.png)

![Phase 1 Screenshot 16](screenshots/Code0/Phase-1/Screenshot%202026-12-12%20102641.png)

### Phase 2 – Backend Foundation

The following screenshots document backend development activities, including database configuration, model implementation, and authentication-related work.

![Phase 2 Screenshot 1](screenshots/Code0/Phase-2/Screenshot%202026-12-12%20115816.png)

![Phase 2 Screenshot 2](screenshots/Code0/Phase-2/Screenshot%202026-12-12%20115829.png)

![Phase 2 Screenshot 3](screenshots/Code0/Phase-2/Screenshot%202026-12-12%20115842.png)

![Phase 2 Screenshot 4](screenshots/Code0/Phase-2/Screenshot%202026-12-12%20120208.png)

![Phase 2 Screenshot 5](screenshots/Code0/Phase-2/Screenshot%202026-12-12%20120320.png)

![Phase 2 Screenshot 6](screenshots/Code0/Phase-2/Screenshot%202026-12-12%20120333.png)

![Phase 2 Screenshot 7](screenshots/Code0/Phase-2/Screenshot%202026-12-12%20120345.png)

![Phase 2 Screenshot 8](screenshots/Code0/Phase-2/Screenshot%202026-12-12%20120357.png)

![Phase 2 Screenshot 9](screenshots/Code0/Phase-2/Screenshot%202026-12-12%20120458.png)

![Phase 2 Screenshot 10](screenshots/Code0/Phase-2/Screenshot%202026-12-12%20120510.png)

![Phase 2 Screenshot 11](screenshots/Code0/Phase-2/Screenshot%202026-12-12%20120527.png)

![Phase 2 Screenshot 12](screenshots/Code0/Phase-2/Screenshot%202026-12-12%20120540.png)

For detailed information about the objectives, Code0 contributions, independent verification, verification results, and outcomes of these activities, refer to [Code0 Development Activities](documentation/Code0-Development-Activities.md).



## Known Limitations and Future Improvements

- Automated backend API tests need to be added.
- Additional automated security testing is recommended.
- Automated backend API tests still need to be added.
- Additional automated security testing is recommended.
- Further improvements can be made to test coverage and maintainability.
- Further improvements can be made to test coverage and application maintainability.




## Author

**Mohamed Ayup I**
email-ayupsalma2@gmail.com

GitHub: https://github.com/mohamedayup

## Repository

https://github.com/mohamedayup/careertrack

---

Developed as a practical full-stack MERN application for the Frigga Cloud Labs Software Developer Intern assessment.
