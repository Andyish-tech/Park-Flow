import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ParkingProvider } from './context/ParkingContext.jsx';
createRoot(document.getElementById('root')).render(<React.StrictMode><AuthProvider><ParkingProvider><App /></ParkingProvider></AuthProvider></React.StrictMode>);
