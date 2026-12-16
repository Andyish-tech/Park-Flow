import { FIRST_BAYS, UPPER_BAYS } from './mockParkingSlots.js';

export const arrivals = [2, 7, 6, 7, 7, 1];
export const arrivalHours = ['04:00', '05:00', '06:00', '07:00', '08:00', '09:00'];
export const initialSessions = [
  ...FIRST_BAYS.filter(bay => bay[1] === 'occupied').map(([slot, , plate, type, time], index) => ({ ticket: `PF-${1048 - index}`, plate, type, slot, date: '16 Dec 2026', time, status: 'Active' })),
  ...UPPER_BAYS.filter(bay => bay[1] === 'occupied').map(([slot, , plate, type, time], index) => ({ ticket: `PF-${1034 - index}`, plate, type, slot, date: '16 Dec 2026', time, status: 'Active' })),
  ...['RAF 681 B|SUV|B04','RAB 772 A|Truck|A03','RAJ 863 D|SUV|C02','RAL 603 D|Sedan|A02','RAE 954 C|Sedan|B01','RAG 694 C|Motorcycle|C01','RAK 876 A|Sedan|C03','RAM 616 A|Van|A03','RAF 967 D|Van|B02','RAH 707 D|Pickup|C02','RAD 798 C|SUV|B01','RAL 889 B|Truck|C04','RAB 629 B|SUV|A04','RAE 811 D|Motorcycle|B02','RAM 902 C|Sedan|A01','RAC 642 C|Sedan|B01','RAH 993 B|Sedan|B04','RAK 733 B|Van|C04','RAF 824 A|Pickup|B03','RAJ 1006 C|Truck|C01'].map((value, index) => {
    const [plate, type, slot] = value.split('|');
    return { ticket: `PF-${1011 - index}`, plate, type, slot, date: `${Math.max(10, 15 - Math.floor(index / 3))} Dec 2026`, time: '05:35 PM', status: 'Completed' };
  }),
];
