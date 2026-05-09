# OLEACARE Frontend

Angular 17 frontend application for OLEACARE - Agricultural ML prediction system.

## 🚀 Features

- Dashboard for farmers
- ML predictions for olive leaf disease detection
- Real-time IoT sensor data visualization
- Chat assistant for recommendations
- Multi-language support (i18n)
- Material Design UI

## 🛠️ Tech Stack

- **Framework**: Angular 17
- **Language**: TypeScript
- **UI**: Angular Material Design
- **Styling**: SCSS
- **Charts**: Chart.js
- **Real-time**: Socket.io client
- **HTTP**: RxJS + HttpClient

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn
- Angular CLI 17+

## 🔧 Installation

```bash
npm install
```

## 🏃 Development

```bash
ng serve
# or
npm start
```

Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## 🏗️ Build Production

```bash
ng build --configuration production
```

The build artifacts will be stored in the `dist/` directory.

## 📦 Environment Variables

### Development (.env)
```env
BACKEND_API_URL=http://localhost:3000/api
ML_SERVICE_URL=http://localhost:5000
NG_APP_ENVIRONMENT=development
NG_APP_DEBUG=true
```

### Production (.env.production)
```env
BACKEND_API_URL=https://oleacare-backend-api.azurewebsites.net/api
ML_SERVICE_URL=https://oleacare-ml-service.azurewebsites.net
NG_APP_ENVIRONMENT=production
NG_APP_DEBUG=false
```

## 🚀 Deployment

### Vercel
```bash
npm install -g vercel
vercel deploy --prod
```

### Netlify
```bash
npm run build
# Drag and drop dist/oleacare-frontend/ folder to Netlify
```

## 📚 Project Structure

```
src/
├── app/
│   ├── components/      # Reusable components
│   ├── dialogs/         # Dialog components
│   ├── guards/          # Route guards
│   ├── models/          # TypeScript models
│   ├── pages/           # Page components
│   ├── services/        # Services (API, etc)
│   ├── shared/          # Shared utilities
│   ├── app.component.*  # App root component
│   ├── app.module.ts    # App module
│   └── app-routing.module.ts # Routes
├── assets/              # Static assets
├── styles/              # Global styles
├── environments/        # Environment configs
├── index.html           # HTML entry
├── main.ts             # App bootstrap
└── styles.scss         # Global styles
```

## 🔑 Key Services

- **api.service.ts**: HTTP requests to backend
- **iot.service.ts**: IoT sensor data
- **prediction.service.ts**: ML predictions
- **auth.service.ts**: Authentication

## 🧪 Testing

```bash
ng test
```

## 🐛 Debugging

- Open browser DevTools (F12)
- Check Console for errors
- Use Angular DevTools extension for debugging

## 📖 Documentation

See parent documentation:
- [ARCHITECTURE.md](../ARCHITECTURE.md)
- [QUICK_START.md](../QUICK_START.md)
- [COMMON_COMMANDS.md](../COMMON_COMMANDS.md)

## 🤝 Contributing

1. Create a feature branch
2. Commit your changes
3. Push to the branch
4. Create a Pull Request

## 📝 License

ESPRIT - OleaCare Project

## 👨‍💻 Author

Cheima Barhoumi - ESPRIT Student
