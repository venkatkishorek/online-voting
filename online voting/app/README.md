# Online Voting & Polling System

A modern, responsive web application built with Angular for creating and managing polls with live results. This system allows administrators to create polls and users to vote, with real-time updates and beautiful UI.

## Features

### 🎯 Core Functionality
- **Poll Creation**: Admins can create polls with multiple options
- **Voting System**: Users can vote on active polls
- **Live Results**: Real-time poll results with visual progress bars
- **User Management**: Simple user authentication system
- **Poll Management**: Activate/deactivate polls, set expiration dates

### 📊 Dashboard
- Live statistics overview
- Visual poll results with progress bars
- Interactive poll cards
- Real-time vote counts

### 👤 User Interface
- Clean voting interface
- Poll status indicators
- Vote confirmation system
- Results viewing

### ⚙️ Admin Panel
- Poll creation and editing
- Poll management (activate/deactivate/delete)
- Real-time statistics
- User-friendly forms

## Technology Stack

- **Frontend**: Angular 20+ with TypeScript
- **Styling**: CSS3 with modern features (Grid, Flexbox, Backdrop-filter)
- **State Management**: Angular Signals
- **Data Persistence**: Local Storage
- **Routing**: Angular Router with lazy loading

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Navigate to the app directory:
```bash
cd app
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

4. Open your browser and navigate to `http://localhost:4200`

## Usage

### For Administrators
1. Navigate to the Admin panel
2. Create new polls with multiple options
3. Set expiration dates (optional)
4. Activate/deactivate polls as needed
5. Monitor live statistics

### For Users
1. Navigate to the Vote page
2. Enter your name and email
3. Browse available polls
4. Vote on active polls
5. View results in real-time

### Dashboard
- View all polls and their current status
- See live vote counts and percentages
- Click on polls to view detailed results

## Project Structure

```
app/
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   ├── dashboard/          # Dashboard component
│   │   │   ├── admin/              # Admin panel component
│   │   │   └── user/               # User voting component
│   │   ├── models/
│   │   │   └── poll.model.ts       # Data models and interfaces
│   │   ├── services/
│   │   │   └── voting.service.ts   # Core voting logic and data management
│   │   ├── app.ts                  # Main app component
│   │   ├── app.routes.ts           # Routing configuration
│   │   └── app.config.ts           # App configuration
│   └── main.ts                     # Application bootstrap
```

## Key Features Explained

### Real-time Updates
The application uses Angular Signals for reactive state management, ensuring that all components update automatically when data changes.

### Data Persistence
All data is stored in the browser's local storage, making it persistent across sessions without requiring a backend server.

### Responsive Design
The application is fully responsive and works seamlessly on desktop, tablet, and mobile devices.

### Modern UI/UX
- Glassmorphism design elements
- Smooth animations and transitions
- Intuitive user interface
- Accessible design patterns

## Customization

### Adding New Poll Types
Extend the `Poll` interface in `poll.model.ts` to add new poll types or features.

### Styling
Modify the CSS files in each component directory to customize the appearance.

### Functionality
Extend the `VotingService` to add new features like poll categories, user roles, or advanced analytics.

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source and available under the MIT License.

## Future Enhancements

- Backend integration with real database
- User authentication and authorization
- Poll categories and tags
- Advanced analytics and reporting
- Email notifications
- Social sharing features
- Mobile app version