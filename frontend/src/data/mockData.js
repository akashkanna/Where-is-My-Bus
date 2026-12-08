export const initialBuses = [
  { id: '12', bus_number: '12', route: 'Periyar Bus Stand → College Campus', driver: 'Karthik Raja', speed: 35, status: 'On Time', stops: ['Periyar Bus Stand', 'Palanganatham', 'Bypass Road', 'Kalavasal', 'Arappalayam', 'Main Campus'], coordinates: [310, 340] },
  { id: '07', bus_number: '07', route: 'Mattuthavani → Campus', driver: 'Senthil Nathan', speed: 18, status: 'Delayed', stops: ['Mattuthavani', 'KK Nagar', 'Anna Bus Stand', 'Main Campus'], coordinates: [520, 390] },
  { id: '18', bus_number: '18', route: 'Thirumangalam → Campus', driver: 'Muthuvel P', speed: 42, status: 'On Time', stops: ['Thirumangalam', 'Kappalur', 'Thirunagar', 'Main Campus'], coordinates: [180, 210] },
  { id: '04', bus_number: '04', route: 'Goripalayam → Campus', driver: 'Arun Pandian', speed: 31, status: 'On Time', stops: ['Goripalayam', 'Simmakkal', 'Teppakulam', 'Main Campus'], coordinates: [430, 130] },
  { id: '15', bus_number: '15', route: 'Othakadai → Campus', driver: 'Ramesh Babu', speed: 14, status: 'Delayed', stops: ['Othakadai', 'Y. Othakadai', 'Narimedu', 'Main Campus'], coordinates: [640, 290] },
];

export const initialAlerts = [
  { id: 'traffic-07', type: 'delay', title: 'Traffic Delay • Bus 07', message: 'Driver reported 10 mins traffic delay near Kochadai.', time: '5 mins ago' },
  { id: 'departure-12', type: 'arrival', title: 'Departure • Bus 12', message: 'Bus 12 departed Periyar Bus Stand on schedule.', time: '07:50 AM' },
  { id: 'approaching-12', type: 'arrival', title: 'Approaching • Bus 12', message: 'Bus 12 is 4 mins away from Kalavasal.', time: 'Just now' },
];

export const initialUsers = [
  { id: 'user-1', name: 'Ananya Krishnan', bus: '12', mobile: '+91 98421 55410' },
  { id: 'user-2', name: 'Vikram S', bus: '07', mobile: '+91 98421 00000' },
  { id: 'user-3', name: 'Meera R', bus: '18', mobile: '+91 98421 00001' },
];

export const initialSettings = {
  name: 'Thiagarajar College',
  refresh: 15,
  alerts: true,
};
