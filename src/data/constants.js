export const ITEM_TYPES = [
  'Bag',
  'Phone',
  'Umbrella',
  'Shoes',
  'Wallet',
  'Keys',
  'Electronics',
  'Documents',
  'Clothing',
  'Other',
];

export const ITEM_COLOURS = [
  'Black',
  'Dark',
  'Navy',
  'Blue',
  'Red',
  'Brown',
  'Grey',
  'White',
  'Green',
  'Yellow',
  'Silver',
  'Other',
];

export const ROUTES = [
  'Rangpur',
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Khulna',
  'Rajshahi',
];

export const ID_TYPES = [
  'NID',
  'Passport',
  'Driving Licence',
  'Student ID',
  'Other',
];

export const FOUND_STATUSES = [
  'In Store',
  'Possible Match',
  'Handed Over',
  'Disposed',
];

export const LOST_STATUSES = [
  'Open',
  'Possible Match',
  'Resolved',
  'Closed',
];

export const RETENTION_DAYS = 30;
export const EXPIRING_SOON_DAYS = 5;
export const DEFAULT_MATCH_THRESHOLD = 40;

export const USERS = [
  {
    id: 'alam',
    username: 'alam',
    password: 'admin123',
    name: 'Mr. Alam',
    role: 'admin',
    title: 'Terminal Manager',
    initials: 'MA',
  },
  {
    id: 'driver',
    username: 'driver',
    password: 'driver123',
    name: 'Rahim',
    role: 'driver',
    title: 'Coach Driver',
    initials: 'RH',
  },
];

export const STORAGE_KEYS = {
  STATE: 'foundit_state_v1',
  SESSION: 'foundit_session_v1',
  THEME: 'foundit_theme_v1',
};
