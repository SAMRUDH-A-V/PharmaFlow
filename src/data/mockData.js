// Shared mock data used across all pages
export const MEDICINES = [
  { id: 1, name: 'Paracetamol 500mg', category: 'Analgesic',      batch: 'PCT001', expiry: '2026-12-15', purchasePrice: 18, sellingPrice: 25, price: 25, stock: 500, supplier: 'MedPlus Pharma' },
  { id: 2, name: 'Amoxicillin 250mg', category: 'Antibiotic',     batch: 'AMX001', expiry: '2026-11-28', purchasePrice: 32, sellingPrice: 45, price: 45, stock: 120, supplier: 'LifeCare Labs' },
  { id: 3, name: 'Cetirizine 10mg',   category: 'Antihistamine',  batch: 'CET001', expiry: '2027-01-10', purchasePrice: 20, sellingPrice: 30, price: 30, stock: 800, supplier: 'Sun Pharma' },
  { id: 4, name: 'Vitamin D3',         category: 'Supplement',     batch: 'VIT001', expiry: '2027-03-22', purchasePrice: 42, sellingPrice: 60, price: 60, stock: 350, supplier: 'MedPlus Pharma' },
  { id: 5, name: 'Omeprazole 20mg',   category: 'Gastric',        batch: 'OME001', expiry: '2026-12-05', purchasePrice: 28, sellingPrice: 40, price: 40, stock: 50,  supplier: 'Cipla Ltd' },
  { id: 6, name: 'Metformin 500mg',   category: 'Diabetic',       batch: 'MET001', expiry: '2027-05-18', purchasePrice: 38, sellingPrice: 55, price: 55, stock: 300, supplier: 'LifeCare Labs' },
  { id: 7, name: 'Atorvastatin 10mg', category: 'Cardiac',        batch: 'ATO001', expiry: '2027-02-14', purchasePrice: 56, sellingPrice: 80, price: 80, stock: 180, supplier: 'Sun Pharma' },
  { id: 8, name: 'Azithromycin 500mg',category: 'Antibiotic',     batch: 'AZI001', expiry: '2026-10-30', purchasePrice: 85, sellingPrice: 120, price: 120, stock: 60, supplier: 'Cipla Ltd' },
  { id: 9, name: 'Ibuprofen 400mg',   category: 'Analgesic',      batch: 'IBU001', expiry: '2027-06-25', purchasePrice: 14, sellingPrice: 20, price: 20, stock: 420, supplier: 'MedPlus Pharma' },
  { id: 10, name: 'Montelukast 10mg', category: 'Respiratory',    batch: 'MON001', expiry: '2027-04-12', purchasePrice: 65, sellingPrice: 90, price: 90, stock: 25,  supplier: 'Sun Pharma' },
];

export const SUPPLIERS = [
  { id: 1, name: 'MedPlus Pharma',  contact: 'Rajan Kumar',    phone: '+91 98765 43210', email: 'rajan@medplus.com',  city: 'Mumbai',    medicines: 42, rating: 4.8 },
  { id: 2, name: 'LifeCare Labs',   contact: 'Priya Singh',    phone: '+91 91234 56780', email: 'priya@lifecare.com', city: 'Delhi',     medicines: 35, rating: 4.5 },
  { id: 3, name: 'Sun Pharma',      contact: 'Amit Shah',      phone: '+91 99887 76655', email: 'amit@sunpharma.com', city: 'Ahmedabad', medicines: 60, rating: 4.9 },
  { id: 4, name: 'Cipla Ltd',       contact: 'Neha Sharma',    phone: '+91 97654 32109', email: 'neha@cipla.com',     city: 'Pune',      medicines: 55, rating: 4.7 },
];

export const RETAILERS = [
  { id: 1, name: 'City Pharmacy',     contact: 'Suresh Kumar',  phone: '+91 98000 12345', city: 'Chennai',  orders: 24, totalSpend: 48000 },
  { id: 2, name: 'Apollo Medicals',   contact: 'Lata Nair',     phone: '+91 99001 23456', city: 'Bangalore', orders: 18, totalSpend: 36000 },
  { id: 3, name: 'HealthFirst Store', contact: 'Ramesh Pillai', phone: '+91 97002 34567', city: 'Hyderabad', orders: 32, totalSpend: 72000 },
  { id: 4, name: 'CurePlus Pharmacy', contact: 'Deepa Joshi',   phone: '+91 96003 45678', city: 'Kolkata',   orders: 12, totalSpend: 22000 },
];

export const PURCHASES = [
  { id: 1, supplier: 'MedPlus Pharma',  medicine: 'Paracetamol 500mg', qty: 500, cost: 9000, date: '2026-10-20', status: 'Received' },
  { id: 2, supplier: 'LifeCare Labs',   medicine: 'Amoxicillin 250mg', qty: 200, cost: 6400, date: '2026-10-22', status: 'Received' },
  { id: 3, supplier: 'Sun Pharma',      medicine: 'Cetirizine 10mg',   qty: 400, cost: 8000, date: '2026-10-25', status: 'Received' },
  { id: 4, supplier: 'Cipla Ltd',       medicine: 'Omeprazole 20mg',   qty: 150, cost: 4200, date: '2026-11-01', status: 'Pending' },
  { id: 5, supplier: 'MedPlus Pharma',  medicine: 'Ibuprofen 400mg',   qty: 300, cost: 4200, date: '2026-11-03', status: 'Received' },
];

export const SALES = [
  { id: 1, medicine: 'Paracetamol 500mg', qty: 20, price: 25, total: 500,  date: '2026-11-01', customer: 'City Pharmacy' },
  { id: 2, medicine: 'Cetirizine 10mg',   qty: 15, price: 30, total: 450,  date: '2026-11-02', customer: 'Apollo Medicals' },
  { id: 3, medicine: 'Vitamin D3',         qty: 10, price: 60, total: 600,  date: '2026-11-03', customer: 'HealthFirst Store' },
  { id: 4, medicine: 'Ibuprofen 400mg',   qty: 25, price: 20, total: 500,  date: '2026-11-04', customer: 'CurePlus Pharmacy' },
];

export const RETAILER_ORDERS = [
  { id: 'ORD-1001', medicine: 'Paracetamol 500mg (5x)', qty: 5, total: 125, date: '2026-10-28', status: 'Delivered' },
  { id: 'ORD-1002', medicine: 'Cetirizine 10mg (3x)',   qty: 3, total: 90,  date: '2026-11-01', status: 'Shipped' },
  { id: 'ORD-1003', medicine: 'Vitamin D3 (2x)',         qty: 2, total: 120, date: '2026-11-03', status: 'Pending' },
];

export const SALES_CHART = [
  { month: 'Jun', sales: 42000 },
  { month: 'Jul', sales: 55000 },
  { month: 'Aug', sales: 48000 },
  { month: 'Sep', sales: 61000 },
  { month: 'Oct', sales: 73000 },
  { month: 'Nov', sales: 82000 },
];

export const PURCHASE_CHART = [
  { month: 'Jun', purchases: 30000 },
  { month: 'Jul', purchases: 38000 },
  { month: 'Aug', purchases: 34000 },
  { month: 'Sep', purchases: 44000 },
  { month: 'Oct', purchases: 52000 },
  { month: 'Nov', purchases: 59000 },
];

export const STOCK_STATUS = [
  { name: 'In Stock', value: 80, color: '#1976d2' },
  { name: 'Low Stock', value: 15, color: '#f57c00' },
  { name: 'Out of Stock', value: 5, color: '#c62828' },
];

export const TOP_MEDICINES = [
  { name: 'Paracetamol 500mg', units: 2500 },
  { name: 'Amoxicillin 250mg', units: 1800 },
  { name: 'Vitamin D3',         units: 1200 },
  { name: 'Cetirizine 10mg',   units: 950 },
];
