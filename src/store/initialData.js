import { addDays, getTodayString } from '../utils/dateUtils';

export const createInitialDemoData = () => {
  const today = getTodayString();

  const d = (offsetDays) => addDays(today, offsetDays);
  const ts = (offsetDays, hour = 10, min = 30) => {
    const dateStr = d(offsetDays);
    return `${dateStr}T${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}:00`;
  };

  return {
    version: 5,
    settings: {
      factoryName: 'TanaBana',
      supervisorBackdateDays: 2,
      warpingRatePerMeter: 0.8,
      creditDays: 30,
    },
    users: [
      {
        id: 'USR-1',
        name: 'Rameshbhai Patel',
        role: 'admin',
        pin: '1234',
      },
      {
        id: 'USR-2',
        name: 'Sureshbhai Makwana',
        role: 'supervisor',
        pin: '1111',
      },
    ],
    yarnQualities: [
      '40s Cotton',
      '30s Viscose',
      '50s Polyester',
      '60s Combed Cotton',
    ],
    clothQualities: [
      'Plain Grey 44"',
      'Cotton Cambric 60x60',
      'Roto Shirting',
      'PC Dobby',
    ],
    parties: [
      {
        id: 'PRT-1',
        name: 'Shree Ganesh Yarn Agency',
        mobile: '9825112233',
        gst: '24AABCS1429B1Z5',
        city: 'Surat',
        type: 'seller',
        createdAt: ts(-20),
      },
      {
        id: 'PRT-2',
        name: 'Ambika Spinning Mills',
        mobile: '9824044556',
        gst: '24AAACA5521K1Z8',
        city: 'Ahmedabad',
        type: 'seller',
        createdAt: ts(-20),
      },
      {
        id: 'PRT-3',
        name: 'Patel Yarn Traders',
        mobile: '9909033445',
        gst: '',
        city: 'Bhiwandi',
        type: 'seller',
        createdAt: ts(-20),
      },
      {
        id: 'PRT-4',
        name: 'Navrang Textile House',
        mobile: '9879011223',
        gst: '24AAACN7732M1Z2',
        city: 'Surat',
        type: 'customer',
        createdAt: ts(-20),
      },
      {
        id: 'PRT-5',
        name: 'Mahalaxmi Fabrics',
        mobile: '9825266778',
        gst: '',
        city: 'Jetpur',
        type: 'customer',
        createdAt: ts(-20),
      },
    ],
    karigars: [
      { id: 'KGR-1', name: 'Maheshbhai Rathod', mobile: '9825010101', rate: 8.5, pieceRate: 12, status: 'Working' },
      { id: 'KGR-2', name: 'Dineshbhai Solanki', mobile: '9825020202', rate: 9.0, pieceRate: 12, status: 'Working' },
      { id: 'KGR-3', name: 'Raju Parmar', mobile: '9825030303', rate: 8.5, pieceRate: 12, status: 'Working' },
      { id: 'KGR-4', name: 'Kishore Chauhan', mobile: '9825040404', rate: 10.0, pieceRate: 12, status: 'Working' },
      { id: 'KGR-5', name: 'Vinod Jadeja', mobile: '9825050505', rate: 9.5, pieceRate: 12, status: 'Working' },
      { id: 'KGR-6', name: 'Prakash Gohil', mobile: '9825060606', rate: 8.0, pieceRate: 12, status: 'Working' },
    ],
    yarnPurchases: [
      { id: 'YRN-1', billNo: 'YB-0001', partyId: 'PRT-1', date: d(-14), billNumber: 'SG-401', dueDate: '', quality: '40s Cotton', kg: 220, rate: 265, total: 58300, paid: 58300, balance: 0, remarks: 'Cone packed', createdBy: 'Rameshbhai Patel', createdAt: ts(-14, 11) },
      { id: 'YRN-2', billNo: 'YB-0002', partyId: 'PRT-2', date: d(-12), billNumber: 'ASM-118', dueDate: '', quality: '30s Viscose', kg: 110, rate: 290, total: 31900, paid: 20000, balance: 11900, remarks: 'Morning delivery', createdBy: 'Rameshbhai Patel', createdAt: ts(-12, 12) },
      { id: 'YRN-3', billNo: 'YB-0003', partyId: 'PRT-3', date: d(-10), billNumber: 'PY-88', dueDate: '', quality: '50s Polyester', kg: 180, rate: 210, total: 37800, paid: 37800, balance: 0, remarks: '', createdBy: 'Rameshbhai Patel', createdAt: ts(-10, 14) },
      { id: 'YRN-4', billNo: 'YB-0004', partyId: 'PRT-1', date: d(-9), billNumber: 'SG-419', dueDate: '', quality: '60s Combed Cotton', kg: 160, rate: 340, total: 54400, paid: 30000, balance: 24400, remarks: 'First grade', createdBy: 'Rameshbhai Patel', createdAt: ts(-9, 10) },
      { id: 'YRN-5', billNo: 'YB-0005', partyId: 'PRT-2', date: d(-7), billNumber: 'ASM-129', dueDate: '', quality: '40s Cotton', kg: 180, rate: 268, total: 48240, paid: 48240, balance: 0, remarks: '', createdBy: 'Rameshbhai Patel', createdAt: ts(-7, 15) },
      { id: 'YRN-6', billNo: 'YB-0006', partyId: 'PRT-3', date: d(-5), billNumber: 'PY-95', dueDate: '', quality: '30s Viscose', kg: 80, rate: 292, total: 23360, paid: 10000, balance: 13360, remarks: 'Urgent lot', createdBy: 'Rameshbhai Patel', createdAt: ts(-5, 11) },
      { id: 'YRN-7', billNo: 'YB-0007', partyId: 'PRT-1', date: d(-4), billNumber: 'SG-432', dueDate: '', quality: '50s Polyester', kg: 140, rate: 212, total: 29680, paid: 29680, balance: 0, remarks: '', createdBy: 'Rameshbhai Patel', createdAt: ts(-4, 16) },
      { id: 'YRN-8', billNo: 'YB-0008', partyId: 'PRT-2', date: d(-3), billNumber: 'ASM-141', dueDate: '', quality: '60s Combed Cotton', kg: 150, rate: 342, total: 51300, paid: 25000, balance: 26300, remarks: '', createdBy: 'Rameshbhai Patel', createdAt: ts(-3, 13) },
      { id: 'YRN-9', billNo: 'YB-0009', partyId: 'PRT-1', date: d(-2), billNumber: 'SG-448', dueDate: '', quality: '40s Cotton', kg: 150, rate: 270, total: 40500, paid: 20000, balance: 20500, remarks: 'Received by tempo', createdBy: 'Rameshbhai Patel', createdAt: ts(-2, 10) },
      { id: 'YRN-10', billNo: 'YB-0010', partyId: 'PRT-3', date: d(-1), billNumber: 'PY-104', dueDate: '', quality: '50s Polyester', kg: 120, rate: 215, total: 25800, paid: 0, balance: 25800, remarks: 'Credit 15 days', createdBy: 'Rameshbhai Patel', createdAt: ts(-1, 17) },
    ],
    karigarEntries: [
      // Day -6 (4 entries)
      { id: 'KE-1', date: d(-6), karigarId: 'KGR-1', machineId: 'MC-1', quality: 'Plain Grey 44"', meter: 112, remarks: '', rateSnapshot: 8.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-6, 18) },
      { id: 'KE-2', date: d(-6), karigarId: 'KGR-2', machineId: 'MC-2', quality: 'Cotton Cambric 60x60', meter: 96, remarks: '', rateSnapshot: 9.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(-6, 18, 10) },
      { id: 'KE-3', date: d(-6), karigarId: 'KGR-3', machineId: 'MC-3', quality: 'Roto Shirting', meter: 108, remarks: '', rateSnapshot: 8.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-6, 18, 20) },
      { id: 'KE-4', date: d(-6), karigarId: 'KGR-4', machineId: 'MC-4', quality: 'PC Dobby', meter: 88, remarks: '', rateSnapshot: 10.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(-6, 18, 30) },

      // Day -5 (4 entries)
      { id: 'KE-5', date: d(-5), karigarId: 'KGR-1', machineId: 'MC-1', quality: 'Plain Grey 44"', meter: 118, remarks: '', rateSnapshot: 8.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-5, 18) },
      { id: 'KE-6', date: d(-5), karigarId: 'KGR-2', machineId: 'MC-2', quality: 'Cotton Cambric 60x60', meter: 102, remarks: '', rateSnapshot: 9.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(-5, 18, 15) },
      { id: 'KE-7', date: d(-5), karigarId: 'KGR-5', machineId: 'MC-5', quality: 'Roto Shirting', meter: 115, remarks: '', rateSnapshot: 9.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-5, 18, 25) },
      { id: 'KE-8', date: d(-5), karigarId: 'KGR-6', machineId: 'MC-6', quality: 'Plain Grey 44"', meter: 98, remarks: '', rateSnapshot: 8.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(-5, 18, 40) },

      // Day -4 (4 entries)
      { id: 'KE-9', date: d(-4), karigarId: 'KGR-3', machineId: 'MC-3', quality: 'Roto Shirting', meter: 120, remarks: '', rateSnapshot: 8.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-4, 18) },
      { id: 'KE-10', date: d(-4), karigarId: 'KGR-4', machineId: 'MC-4', quality: 'PC Dobby', meter: 94, remarks: '', rateSnapshot: 10.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(-4, 18, 10) },
      { id: 'KE-11', date: d(-4), karigarId: 'KGR-5', machineId: 'MC-5', quality: 'Cotton Cambric 60x60', meter: 105, remarks: '', rateSnapshot: 9.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-4, 18, 25) },
      { id: 'KE-12', date: d(-4), karigarId: 'KGR-6', machineId: 'MC-6', quality: 'Plain Grey 44"', meter: 110, remarks: '', rateSnapshot: 8.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(-4, 18, 40) },

      // Day -3 (4 entries)
      { id: 'KE-13', date: d(-3), karigarId: 'KGR-1', machineId: 'MC-1', quality: 'Plain Grey 44"', meter: 124, remarks: '', rateSnapshot: 8.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-3, 18) },
      { id: 'KE-14', date: d(-3), karigarId: 'KGR-2', machineId: 'MC-2', quality: 'Cotton Cambric 60x60', meter: 100, remarks: '', rateSnapshot: 9.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(-3, 18, 12) },
      { id: 'KE-15', date: d(-3), karigarId: 'KGR-3', machineId: 'MC-3', quality: 'Roto Shirting', meter: 114, remarks: '', rateSnapshot: 8.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-3, 18, 24) },
      { id: 'KE-16', date: d(-3), karigarId: 'KGR-4', machineId: 'MC-4', quality: 'PC Dobby', meter: 92, remarks: '', rateSnapshot: 10.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(-3, 18, 36) },

      // Day -2 (4 entries)
      { id: 'KE-17', date: d(-2), karigarId: 'KGR-1', machineId: 'MC-1', quality: 'Plain Grey 44"', meter: 115, remarks: '', rateSnapshot: 8.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-2, 18) },
      { id: 'KE-18', date: d(-2), karigarId: 'KGR-2', machineId: 'MC-2', quality: 'Cotton Cambric 60x60', meter: 98, remarks: '', rateSnapshot: 9.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(-2, 18, 15) },
      { id: 'KE-19', date: d(-2), karigarId: 'KGR-5', machineId: 'MC-5', quality: 'Roto Shirting', meter: 118, remarks: '', rateSnapshot: 9.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-2, 18, 30) },
      { id: 'KE-20', date: d(-2), karigarId: 'KGR-6', machineId: 'MC-6', quality: 'Plain Grey 44"', meter: 106, remarks: '', rateSnapshot: 8.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(-2, 18, 45) },

      // Day -1 (5 entries)
      { id: 'KE-21', date: d(-1), karigarId: 'KGR-1', machineId: 'MC-1', quality: 'Plain Grey 44"', meter: 122, remarks: '', rateSnapshot: 8.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-1, 18) },
      { id: 'KE-22', date: d(-1), karigarId: 'KGR-2', machineId: 'MC-2', quality: 'Cotton Cambric 60x60', meter: 104, remarks: '', rateSnapshot: 9.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(-1, 18, 10) },
      { id: 'KE-23', date: d(-1), karigarId: 'KGR-3', machineId: 'MC-3', quality: 'Roto Shirting', meter: 110, remarks: '', rateSnapshot: 8.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-1, 18, 20) },
      { id: 'KE-24', date: d(-1), karigarId: 'KGR-4', machineId: 'MC-4', quality: 'PC Dobby', meter: 95, remarks: '', rateSnapshot: 10.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(-1, 18, 30) },
      { id: 'KE-25', date: d(-1), karigarId: 'KGR-5', machineId: 'MC-5', quality: 'PC Dobby', meter: 108, remarks: '', rateSnapshot: 9.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(-1, 18, 40) },

      // Today (5 entries)
      { id: 'KE-26', date: d(0), karigarId: 'KGR-1', machineId: 'MC-1', quality: 'Plain Grey 44"', meter: 116, remarks: 'Day shift', rateSnapshot: 8.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(0, 11, 15) },
      { id: 'KE-27', date: d(0), karigarId: 'KGR-2', machineId: 'MC-2', quality: 'Cotton Cambric 60x60', meter: 95, remarks: '', rateSnapshot: 9.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(0, 11, 30) },
      { id: 'KE-28', date: d(0), karigarId: 'KGR-3', machineId: 'MC-3', quality: 'Roto Shirting', meter: 112, remarks: '', rateSnapshot: 8.5, createdBy: 'Sureshbhai Makwana', createdAt: ts(0, 12, 5) },
      { id: 'KE-29', date: d(0), karigarId: 'KGR-4', machineId: 'MC-4', quality: 'PC Dobby', meter: 90, remarks: '', rateSnapshot: 10.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(0, 12, 20) },
      { id: 'KE-30', date: d(0), karigarId: 'KGR-6', machineId: 'MC-6', quality: 'Plain Grey 44"', meter: 104, remarks: '', rateSnapshot: 8.0, createdBy: 'Sureshbhai Makwana', createdAt: ts(0, 12, 45) },
    ],
    sareeQualities: ['Silk Jacquard', 'Cotton Butta'],
    operators: [
      { id: 'OPR-1', name: 'Hareshbhai Desai', mobile: '9825070707', status: 'Working', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
      { id: 'OPR-2', name: 'Jayesh Vaghela', mobile: '9825080808', status: 'Working', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
    ],
    machines: [
      { id: 'MC-1', machineNo: 'M-01', type: 'Normal Power Loom', workerId: 'KGR-1', operatorId: 'OPR-1', status: 'Running', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
      { id: 'MC-2', machineNo: 'M-02', type: 'Normal Power Loom', workerId: 'KGR-2', operatorId: 'OPR-1', status: 'Running', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
      { id: 'MC-3', machineNo: 'M-03', type: 'Water Jet Loom', workerId: 'KGR-3', operatorId: 'OPR-1', status: 'Running', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
      { id: 'MC-4', machineNo: 'M-04', type: 'Air Jet Loom', workerId: 'KGR-4', operatorId: 'OPR-2', status: 'Running', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
      { id: 'MC-5', machineNo: 'M-05', type: 'Water Jet Loom', workerId: 'KGR-5', operatorId: 'OPR-2', status: 'Running', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
      { id: 'MC-6', machineNo: 'M-06', type: 'Normal Power Loom', workerId: 'KGR-6', operatorId: 'OPR-2', status: 'Stopped', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
      { id: 'MC-8', machineNo: 'M-07', type: 'Air Jet Loom', workerId: 'KGR-2', operatorId: 'OPR-1', status: 'Running', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
      { id: 'MC-7', machineNo: 'R-01', type: 'Rapier Jacquard', workerId: 'KGR-3', operatorId: 'OPR-2', status: 'Running', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
    ],
    sareeEntries: [
      { id: 'SE-1', date: d(-3), karigarId: 'KGR-3', designNo: 'D-501', quality: 'Silk Jacquard', pieces: 6, machineId: 'MC-7', remarks: '', pieceRateSnapshot: 12, createdBy: 'Sureshbhai Makwana', createdAt: ts(-3, 19) },
      { id: 'SE-2', date: d(-2), karigarId: 'KGR-3', designNo: 'D-501', quality: 'Silk Jacquard', pieces: 7, machineId: 'MC-7', remarks: '', pieceRateSnapshot: 12, createdBy: 'Sureshbhai Makwana', createdAt: ts(-2, 19) },
      { id: 'SE-3', date: d(-1), karigarId: 'KGR-3', designNo: 'D-502', quality: 'Cotton Butta', pieces: 8, machineId: 'MC-7', remarks: '', pieceRateSnapshot: 12, createdBy: 'Sureshbhai Makwana', createdAt: ts(-1, 19) },
      { id: 'SE-4', date: d(0), karigarId: 'KGR-3', designNo: 'D-502', quality: 'Cotton Butta', pieces: 5, machineId: 'MC-7', remarks: 'Day shift', pieceRateSnapshot: 12, createdBy: 'Sureshbhai Makwana', createdAt: ts(0, 13) },
    ],
    warpingPeople: [
      { id: 'WP-1', name: 'Bharatbhai Joshi', mobile: '9825090901', type: 'master', ratePerBeam: 450, status: 'Working', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
      { id: 'WP-2', name: 'Sanjay Thakor', mobile: '9825090902', type: 'worker', ratePerBeam: 300, status: 'Working', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
      { id: 'WP-3', name: 'Naresh Prajapati', mobile: '9825090903', type: 'master', ratePerBeam: 420, status: 'Working', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
      { id: 'WP-4', name: 'Ajay Vasava', mobile: '9825090904', type: 'worker', ratePerBeam: 280, status: 'Working', createdBy: 'Rameshbhai Patel', createdAt: ts(-20) },
    ],
    beamEntries: [
      { id: 'BE-1', date: d(-5), personId: 'WP-1', beamNo: 'B-101', material: '40s Cotton', meter: 1200, partyId: 'PRT-4', remarks: '', rateSnapshot: 450, createdBy: 'Sureshbhai Makwana', createdAt: ts(-5, 17) },
      { id: 'BE-2', date: d(-5), personId: 'WP-2', beamNo: 'B-102', material: '40s Cotton', meter: 1150, partyId: 'PRT-4', remarks: '', rateSnapshot: 300, createdBy: 'Sureshbhai Makwana', createdAt: ts(-5, 17, 30) },
      { id: 'BE-3', date: d(-3), personId: 'WP-1', beamNo: 'B-103', material: '30s Viscose', meter: 1000, partyId: 'PRT-5', remarks: '', rateSnapshot: 450, createdBy: 'Sureshbhai Makwana', createdAt: ts(-3, 17) },
      { id: 'BE-4', date: d(-2), personId: 'WP-2', beamNo: 'B-104', material: '50s Polyester', meter: 1300, partyId: 'PRT-4', remarks: '', rateSnapshot: 300, createdBy: 'Sureshbhai Makwana', createdAt: ts(-2, 17) },
      { id: 'BE-5', date: d(-1), personId: 'WP-1', beamNo: 'B-105', material: '40s Cotton', meter: 1250, partyId: 'PRT-5', remarks: '', rateSnapshot: 450, createdBy: 'Sureshbhai Makwana', createdAt: ts(-1, 17) },
      { id: 'BE-6', date: d(0), personId: 'WP-2', beamNo: 'B-106', material: '40s Cotton', meter: 1100, partyId: '', remarks: 'Own use', rateSnapshot: 300, createdBy: 'Sureshbhai Makwana', createdAt: ts(0, 12) },
      { id: 'BE-7', date: d(0), personId: 'WP-1', beamNo: 'B-107', material: '60s Combed Cotton', meter: 1180, partyId: 'PRT-4', remarks: '', rateSnapshot: 450, createdBy: 'Sureshbhai Makwana', createdAt: ts(0, 13) },
      { id: 'BE-8', date: d(-4), personId: 'WP-3', beamNo: 'B-108', material: '30s Viscose', meter: 980, partyId: 'PRT-5', remarks: '', rateSnapshot: 420, createdBy: 'Sureshbhai Makwana', createdAt: ts(-4, 17) },
      { id: 'BE-9', date: d(-1), personId: 'WP-4', beamNo: 'B-109', material: '50s Polyester', meter: 1220, partyId: 'PRT-5', remarks: '', rateSnapshot: 280, createdBy: 'Sureshbhai Makwana', createdAt: ts(-1, 17, 30) },
      { id: 'BE-10', date: d(0), personId: 'WP-3', beamNo: 'B-110', material: '40s Cotton', meter: 1150, partyId: 'PRT-4', remarks: '', rateSnapshot: 420, createdBy: 'Sureshbhai Makwana', createdAt: ts(0, 14) },
    ],
    warpingBills: [
      { id: 'WBL-1', billNo: 'WB-0001', date: d(-1), partyId: 'PRT-4', beamIds: ['BE-1', 'BE-2'], material: '40s Cotton', rate: 0.8, preparedBy: 'Rameshbhai Patel', remarks: '', createdBy: 'Rameshbhai Patel', createdAt: ts(-1, 19) },
      { id: 'WBL-2', billNo: 'WB-0002', date: d(0), partyId: 'PRT-5', beamIds: ['BE-8', 'BE-9'], material: '30s Viscose, 50s Polyester', rate: 0.8, preparedBy: 'Rameshbhai Patel', remarks: '', createdBy: 'Rameshbhai Patel', createdAt: ts(0, 15) },
    ],
    beamBills: [
      { id: 'BBL-1', billNo: 'BB-0001', date: d(-1), partyId: 'PRT-5', beamIds: ['BE-3'], material: '30s Viscose', rate: 2.5, remarks: '', createdBy: 'Rameshbhai Patel', createdAt: ts(-1, 19, 30) },
    ],
    warpingTransactions: [
      { id: 'WT-1', personId: 'WP-1', date: d(-2), type: 'advance', amount: 500, note: 'Kharchi', createdBy: 'Rameshbhai Patel', createdAt: ts(-2, 18) },
    ],
    workerTargets: [
      { id: 'TG-1', personId: 'KGR-1', period: 'daily', date: d(0), month: '', targetMeter: 110, createdBy: 'Rameshbhai Patel', createdAt: ts(0, 9) },
      { id: 'TG-2', personId: 'KGR-2', period: 'daily', date: d(0), month: '', targetMeter: 110, createdBy: 'Rameshbhai Patel', createdAt: ts(0, 9) },
      { id: 'TG-6', personId: 'KGR-4', period: 'monthly', date: '', month: d(0).slice(0, 7), targetMeter: 2500, createdBy: 'Rameshbhai Patel', createdAt: ts(-6, 9) },
      { id: 'TG-3', personId: 'KGR-1', period: 'monthly', date: '', month: d(0).slice(0, 7), targetMeter: 3000, createdBy: 'Rameshbhai Patel', createdAt: ts(-6, 9) },
    ],
    operatorTargets: [
      { id: 'TG-4', personId: 'OPR-1', period: 'monthly', date: '', month: d(0).slice(0, 7), targetMeter: 6000, createdBy: 'Rameshbhai Patel', createdAt: ts(-6, 9) },
      { id: 'TG-5', personId: 'OPR-2', period: 'daily', date: d(0), month: '', targetMeter: 300, createdBy: 'Rameshbhai Patel', createdAt: ts(0, 9) },
    ],
    brokers: [
      { id: 'BRK-1', name: 'Kantibhai Shah', mobile: '9825101010', city: 'Surat', commissionPct: 1, status: 'Active', createdBy: 'Rameshbhai Patel', createdAt: ts(-60) },
      { id: 'BRK-2', name: 'Mukesh Agarwal', mobile: '9825202020', city: 'Ahmedabad', commissionPct: 1.5, status: 'Active', createdBy: 'Rameshbhai Patel', createdAt: ts(-60) },
    ],
    challans: [
      { id: 'CHL-1', challanNo: 'CH-0001', date: d(-40), partyId: 'PRT-5', orderId: '', brokerId: 'BRK-2', commissionPct: 1.5, items: [{ kind: 'cloth', quality: 'Plain Grey 44"', designNo: '', qty: 500, rate: 46 }], transportName: 'Shree Ram Transport', vehicleNo: 'GJ05AB1234', lrNo: 'LR-7781', issuedBy: 'Rameshbhai Patel', status: 'Delivered', remarks: 'Old lot', createdBy: 'Rameshbhai Patel', createdAt: ts(-40, 16) },
      { id: 'CHL-2', challanNo: 'CH-0002', date: d(-3), partyId: 'PRT-4', orderId: 'ORD-3', brokerId: 'BRK-1', commissionPct: 1, items: [{ kind: 'cloth', quality: 'Roto Shirting', designNo: '', qty: 450, rate: 65 }], transportName: 'Patel Roadways', vehicleNo: 'GJ05CD5678', lrNo: 'LR-8120', issuedBy: 'Rameshbhai Patel', status: 'Delivered', remarks: '', createdBy: 'Rameshbhai Patel', createdAt: ts(-3, 16) },
      { id: 'CHL-3', challanNo: 'CH-0003', date: d(-1), partyId: 'PRT-4', orderId: 'ORD-5', brokerId: '', commissionPct: 0, items: [{ kind: 'saree', quality: 'Silk Jacquard', designNo: 'D-501', qty: 5, rate: 650 }], transportName: 'Hand delivery', vehicleNo: '', lrNo: '', issuedBy: 'Rameshbhai Patel', status: 'Issued', remarks: 'Part lot', createdBy: 'Rameshbhai Patel', createdAt: ts(-1, 18) },
    ],
    receipts: [
      { id: 'RCP-1', no: 'RC-0001', direction: 'in', date: d(-12), partyId: 'PRT-4', against: 'maal', amount: 29250, mode: 'Cash', reference: '', remarks: 'Order advance', orderId: 'ORD-3', createdBy: 'Rameshbhai Patel', createdAt: ts(-12, 9) },
      { id: 'RCP-2', no: 'RC-0002', direction: 'in', date: d(-10), partyId: 'PRT-4', against: 'maal', amount: 10000, mode: 'Cash', reference: '', remarks: 'Order advance', orderId: 'ORD-1', createdBy: 'Rameshbhai Patel', createdAt: ts(-10, 10) },
      { id: 'RCP-3', no: 'RC-0003', direction: 'in', date: d(-5), partyId: 'PRT-5', against: 'maal', amount: 10000, mode: 'Cash', reference: '', remarks: 'Order advance', orderId: 'ORD-2', createdBy: 'Rameshbhai Patel', createdAt: ts(-5, 11) },
      { id: 'RCP-4', no: 'RC-0004', direction: 'in', date: d(-2), partyId: 'PRT-5', against: 'maal', amount: 8000, mode: 'Cash', reference: '', remarks: 'Order advance', orderId: 'ORD-4', createdBy: 'Rameshbhai Patel', createdAt: ts(-2, 15) },
      { id: 'RCP-5', no: 'RC-0005', direction: 'in', date: d(0), partyId: 'PRT-4', against: 'maal', amount: 1880, mode: 'UPI', reference: 'UPI 4581', remarks: 'Warping bill WB-0001', createdBy: 'Rameshbhai Patel', createdAt: ts(0, 10) },
      { id: 'RCP-6', no: 'PM-0001', direction: 'out', date: d(-1), partyId: 'PRT-2', against: 'yarn', amount: 5000, mode: 'Bank', reference: 'NEFT 22019', remarks: 'Part payment', createdBy: 'Rameshbhai Patel', createdAt: ts(-1, 12) },
    ],
    expenses: [
      { id: 'EXP-1', date: d(-3), category: 'Transport', amount: 1200, mode: 'Cash', brokerId: '', remarks: 'Patel Roadways freight', createdBy: 'Rameshbhai Patel', createdAt: ts(-3, 17) },
      { id: 'EXP-2', date: d(-2), category: 'Labour', amount: 800, mode: 'Cash', brokerId: '', remarks: 'Loading labour', createdBy: 'Rameshbhai Patel', createdAt: ts(-2, 17) },
      { id: 'EXP-3', date: d(-1), category: 'Broker Commission', amount: 200, mode: 'UPI', brokerId: 'BRK-1', remarks: 'Commission paid', createdBy: 'Rameshbhai Patel', createdAt: ts(-1, 17) },
    ],
    karigarTransactions: [
      { id: 'KT-1', karigarId: 'KGR-1', date: d(-4), type: 'advance', amount: 1500, note: 'Weekly kharchi', createdBy: 'Rameshbhai Patel', createdAt: ts(-4, 17) },
      { id: 'KT-2', karigarId: 'KGR-2', date: d(-3), type: 'advance', amount: 1000, note: 'Home need', createdBy: 'Rameshbhai Patel', createdAt: ts(-3, 17) },
      { id: 'KT-3', karigarId: 'KGR-1', date: d(-1), type: 'payment', amount: 2500, note: 'Part salary cash', createdBy: 'Rameshbhai Patel', createdAt: ts(-1, 19) },
    ],
    orders: [
      {
        id: 'ORD-1',
        partyId: 'PRT-4',
        orderDate: d(-10),
        deliveryDate: d(-2),
        quality: 'Cotton Cambric 60x60',
        requiredMeter: 500,
        rate: 58,
        advance: 10000,
        status: 'Pending',
        itemType: 'cloth',
        designNo: '',
        brokerId: 'BRK-1',
        remarks: 'Urgent dispatch needed',
        createdBy: 'Rameshbhai Patel',
        createdAt: ts(-10, 10),
      },
      {
        id: 'ORD-2',
        partyId: 'PRT-5',
        orderDate: d(-5),
        deliveryDate: d(1),
        quality: 'Plain Grey 44"',
        requiredMeter: 600,
        rate: 44,
        advance: 10000,
        status: 'In Production',
        itemType: 'cloth',
        designNo: '',
        brokerId: '',
        remarks: 'Standard folding',
        createdBy: 'Rameshbhai Patel',
        createdAt: ts(-5, 11),
      },
      {
        id: 'ORD-3',
        partyId: 'PRT-4',
        orderDate: d(-12),
        deliveryDate: d(-3),
        quality: 'Roto Shirting',
        requiredMeter: 450,
        rate: 65,
        advance: 29250,
        status: 'Delivered',
        itemType: 'cloth',
        designNo: '',
        brokerId: 'BRK-1',
        remarks: 'Full lot sent by transport',
        createdBy: 'Rameshbhai Patel',
        createdAt: ts(-12, 9),
      },
      {
        id: 'ORD-4',
        partyId: 'PRT-5',
        orderDate: d(-2),
        deliveryDate: d(7),
        quality: 'PC Dobby',
        requiredMeter: 350,
        rate: 72,
        advance: 8000,
        status: 'Ready',
        itemType: 'cloth',
        designNo: '',
        brokerId: 'BRK-2',
        remarks: 'Check border finishing',
        createdBy: 'Rameshbhai Patel',
        createdAt: ts(-2, 15),
      },
      {
        id: 'ORD-5',
        partyId: 'PRT-4',
        orderDate: d(-3),
        deliveryDate: d(5),
        itemType: 'saree',
        designNo: 'D-501',
        quality: 'Silk Jacquard',
        requiredMeter: 10,
        rate: 650,
        advance: 0,
        brokerId: '',
        status: 'Pending',
        remarks: 'Wedding lot',
        createdBy: 'Rameshbhai Patel',
        createdAt: ts(-3, 12),
      },
    ],
  };
};

export const createFreshEmptyData = (existingState) => ({
  version: 5,
  settings: existingState?.settings || {
    factoryName: 'TanaBana',
    supervisorBackdateDays: 2,
  },
  users: existingState?.users?.length
    ? existingState.users
    : [
        { id: 'USR-1', name: 'Rameshbhai Patel', role: 'admin', pin: '1234' },
        { id: 'USR-2', name: 'Sureshbhai Makwana', role: 'supervisor', pin: '1111' },
      ],
  yarnQualities: existingState?.yarnQualities?.length
    ? existingState.yarnQualities
    : ['40s Cotton', '30s Viscose'],
  clothQualities: existingState?.clothQualities?.length
    ? existingState.clothQualities
    : ['Plain Grey 44"', 'Cotton Cambric 60x60'],
  parties: [],
  karigars: [],
  yarnPurchases: [],
  karigarEntries: [],
  karigarTransactions: [],
  orders: [],
  sareeEntries: [],
  sareeQualities: existingState?.sareeQualities?.length ? existingState.sareeQualities : [],
  machines: [],
  operators: [],
  warpingPeople: [],
  beamEntries: [],
  warpingBills: [],
  beamBills: [],
  warpingTransactions: [],
  workerTargets: [],
  operatorTargets: [],
  brokers: [],
  challans: [],
  receipts: [],
  expenses: [],
});
