export const FIRST_BAYS = [
  ['A01','available'],['A02','occupied','RAD 123 A','Sedan','09:08 AM'],['A03','available'],['A04','occupied','RAE 456 B','SUV','08:59 AM'],
  ['B01','occupied','RAB 789 C','Motorcycle','08:50 AM'],['B02','available'],['B03','occupied','RAF 241 D','Pickup','08:41 AM'],['B04','available'],
  ['C01','available'],['C02','occupied','RAG 608 A','Sedan','08:32 AM'],['C03','available'],['C04','occupied','RAC 318 C','Van','08:23 AM'],
  ['D01','occupied','RAH 278 C','SUV','08:14 AM'],['D02','occupied','RAJ 291 D','Sedan','08:05 AM'],['D03','available'],['D04','occupied','RAK 304 A','Truck','07:56 AM'],
  ['E01','occupied','RAL 317 B','Sedan','07:47 AM'],['E02','available'],['E03','occupied','RAM 330 C','SUV','07:38 AM'],['E04','occupied','RAB 343 D','Motorcycle','07:29 AM'],
  ['F01','available'],['F02','occupied','RAC 356 A','Pickup','07:20 AM'],['F03','occupied','RAD 369 B','Sedan','07:11 AM'],['F04','available'],
];

export const UPPER_BAYS = [
  ['G01','occupied','RAE 382 C','Van','07:02 AM'],['G02','occupied','RAF 395 D','SUV','06:53 AM'],['G03','available'],['G04','occupied','RAG 408 A','Sedan','06:44 AM'],
  ['H01','occupied','RAH 421 B','Truck','06:35 AM'],['H02','available'],['H03','occupied','RAJ 434 C','Sedan','06:26 AM'],['H04','occupied','RAK 447 D','SUV','06:17 AM'],
  ['I01','available'],['I02','occupied','RAL 460 A','Motorcycle','06:08 AM'],['I03','occupied','RAM 473 B','Pickup','05:59 AM'],['I04','available'],
  ['J01','occupied','RAB 486 C','Sedan','05:50 AM'],['J02','occupied','RAC 499 D','Van','05:41 AM'],['J03','available'],['J04','occupied','RAD 512 A','SUV','05:32 AM'],
  ['K01','occupied','RAE 525 B','Sedan','05:23 AM'],['K02','available'],['K03','occupied','RAF 538 C','Truck','05:14 AM'],['K04','occupied','RAG 551 D','Sedan','05:05 AM'],
  ['L01','available'],['L02','occupied','RAH 564 A','SUV','04:56 AM'],['L03','occupied','RAJ 577 B','Motorcycle','04:47 AM'],['L04','available'],
];

export const facilities = ['Kigali City Parking', 'Remera Parking'];
export const makeBays = () => [...FIRST_BAYS, ...UPPER_BAYS].map(([id, status, plate, type, time], index) => ({ id, status, plate, type, time, ticket: status === 'occupied' ? `PF-${1048 - index}` : null }));
