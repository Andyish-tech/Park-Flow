import { createContext, useContext, useState } from 'react';
import { facilities, makeBays } from '../data/mockParkingSlots.js';
import { initialSessions } from '../data/mockSessions.js';

const ParkingContext = createContext(null);

export function ParkingProvider({ children }) {
  const [facility, setFacility] = useState(facilities[0]);
  const [bays, setBays] = useState(makeBays);
  const [sessions, setSessions] = useState(initialSessions);
  return <ParkingContext.Provider value={{ facility, setFacility, bays, setBays, sessions, setSessions }}>{children}</ParkingContext.Provider>;
}

export function useParking() {
  const context = useContext(ParkingContext);
  if (!context) throw new Error('useParking must be used within ParkingProvider');
  return context;
}
