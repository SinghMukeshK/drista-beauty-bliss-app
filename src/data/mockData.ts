import { Booking, Service } from '../types';

export const bookings: Booking[] = [
  {
    id: 'BKG-001',
    customerName: 'Meera Sharma',
    service: 'Bridal Makeup',
    staff: 'Anjali',
    date: '2026-04-20',
    time: '11:00 AM',
    status: 'confirmed',
    amount: '₹5,500',
    notes: 'Trial done, prefers soft glam look.'
  },
  {
    id: 'BKG-002',
    customerName: 'Priya Verma',
    service: 'Hair Spa',
    staff: 'Ritika',
    date: '2026-04-18',
    time: '03:30 PM',
    status: 'pending',
    amount: '₹1,200'
  }
];

export const services: Service[] = [
  {
    id: 'SRV-101',
    name: 'Bridal Makeup',
    category: 'Makeup',
    duration: '3h',
    price: '₹5,500',
    description: 'Complete bridal makeup package with trial and concierge support.',
    active: true
  },
  {
    id: 'SRV-102',
    name: 'Hair Spa',
    category: 'Hair',
    duration: '1h 30m',
    price: '₹1,200',
    description: 'Restorative hair spa with scalp massage and hydration.',
    active: true
  }
];
