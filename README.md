# Misc Apps - Full-Stack Next.js + MongoDB Application

A comprehensive full-stack productivity application built with Next.js 16, React 19, TypeScript, and MongoDB. This project combines multiple business modules into one authenticated product shell with a modern user experience.

## 🚀 Features

### Core Modules
- **Authentication & Authorization**: Cookie-based JWT authentication with secure session management
- **User Profiles**: Profile management with avatar system and password change
- **Recipes Manager**: Create, edit, and organize recipes with ingredients, tags, and favorites
- **Bookmarks Manager**: Save and categorize web bookmarks with automatic thumbnail generation
- **Notes**: Markdown-based note-taking with tags, search, and pinning
- **Chat Assistant**: AI-powered chat with threaded conversations and persistent history
- **Activity Log**: Track user actions across the application
- **Data Export**: Export all user data in JSON or CSV format

### Technical Features
- **API Documentation**: Auto-generated Swagger/OpenAPI docs
- **Admin Panel**: User management for administrators
- **Responsive Design**: Mobile-first Bootstrap-based UI
- **State Management**: Redux Toolkit for client-side state
- **Type Safety**: Full TypeScript implementation
- **Form Validation**: React Hook Form with Yup schemas

## 🛠️ Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) 16 (App Router)
- **Frontend**: React 19, TypeScript
- **UI Library**: React Bootstrap + Bootstrap 5
- **State Management**: Redux Toolkit
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT with `jose`, bcryptjs for password hashing
- **Form Handling**: React Hook Form + Yup
- **API Docs**: Swagger UI

## 📦 Getting Started

### Prerequisites

- Node.js 18+ and npm
- MongoDB instance (local or cloud)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd nextjs-miscapp-mongodb
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env.local` file in the root directory:
```env
MONGODB_CONNECTION_STRING=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
APP_BASE_URL=http://localhost:3000
```

4. Run the development server:

```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Seed Data (Optional)

Seed recipes for testing:
```bash
npm run seed:recipes -- <userId>
```

## 📚 Project Structure

```
app/
├── api/              # API routes
│   ├── auth/         # Authentication endpoints
│   ├── bookmarks/    # Bookmarks CRUD
│   ├── recipes/      # Recipes CRUD
│   ├── notes/        # Notes CRUD
│   ├── chat/         # Chat threads & messages
│   ├── activity/     # Activity log
│   ├── export/       # Data export
│   ├── profile/      # Profile management
│   └── docs/         # Swagger docs
├── auth/             # Auth pages
├── home/             # Dashboard
├── recipes/          # Recipes UI
├── bookmarks/        # Bookmarks UI
├── notes/            # Notes UI
└── chatapp/          # Chat UI

components/           # React components
contexts/            # React contexts
lib/                 # Utilities and helpers
models/              # Mongoose models
store/               # Redux store
utils/               # Utility functions
```

## 🔐 Authentication

The app uses secure cookie-based JWT authentication:
- HttpOnly cookies for token storage
- 7-day session duration
- Secure cookies in production
- Password hashing with bcryptjs

## 📖 API Documentation

Access the interactive API documentation at `/docs` after starting the development server.

## 🎨 UI/UX

- Bootstrap 5 with custom styling
- CSS Modules for component-specific styles
- Responsive mobile-first design
- Loading skeletons for better UX
- Toast notifications for user feedback

## 📋 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run seed:recipes -- <userId>` - Seed recipe data

## 🗂️ Data Models

- **AuthUser**: User accounts with roles
- **Recipe**: User recipes with ingredients and tags
- **Bookmark**: Web bookmarks with metadata
- **Note**: Markdown notes with tags
- **ChatThread**: Conversation threads
- **ChatMessage**: Individual messages
- **ActivityLog**: User activity tracking

## 🔒 Security Features

- JWT token authentication
- Password hashing
- Role-based access control
- User data isolation
- Secure cookie configuration
- Input validation

## 📄 Documentation

For detailed technical documentation, see:
- [Project Context Summary](./Project_Context_Summary.md) - Complete technical overview
- [UX Context](./UX_CONTEXT.md) - UI/UX design system documentation
- [AppShell Quick Reference](./APPSHELL_QUICK_REFERENCE.md) - Layout system guide

## 🚧 Development Roadmap

See [Project_Context_Summary.md](./Project_Context_Summary.md) for the detailed development roadmap and known gaps.

## 📝 License

This project is for educational and portfolio purposes.

## 🤝 Contributing

This is a personal project, but feedback and suggestions are welcome!

---

**Last Updated**: February 21, 2026
