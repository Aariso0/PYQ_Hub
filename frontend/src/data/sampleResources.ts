import { ResourceItem } from '../types/resource';

export const SAMPLE_RESOURCES: ResourceItem[] = [
  {
    id: 'res-cs301-2024',
    title: 'CS-301 Data Structures End Sem 2024',
    subjectCode: 'CS-301',
    subjectName: 'Data Structures & Algorithms',
    department: 'CSE',
    semester: 3,
    resourceType: 'PYQ',
    examYear: 2024,
    fileId: 'demo-file-1',
    fileName: 'CS-301-EndSem-2024.md',
    fileSize: 2516582,
    mimeType: 'text/markdown',
    uploaderId: 'demo-0801cs211042',
    uploaderHandle: '0801cs211042',
    upvotes: 48,
    downvotes: 2,
    downloads: 312,
    userVote: 0,
    createdAt: '2026-11-18T10:30:00.000Z',
    demoContent: `# SGSITS Indore · End Semester Examination (Nov 2024)
Subject: CS-301 Data Structures & Algorithms
Department: CSE · Semester 3 · Max Marks: 70

1. (a) Derive the time complexity of Heap Sort and prove its O(n log n) worst-case bound.
   (b) Construct an AVL tree by inserting: 45, 22, 68, 12, 30, 27, 81, 90. Show all rotations.

2. (a) Convert the infix expression ((A + B) * C - (D - E)) ^ (F + G) into postfix using a stack.
   (b) Explain Dijkstra's shortest path algorithm with an adjacency list example.

3. (a) Compare B-Trees and B+ Trees for database indexing.
   (b) Implement open addressing with quadratic probing for hash table size 11.`,
  },
  {
    id: 'res-ec402-notes',
    title: 'EC-402 Analog Circuits Handwritten Notes',
    subjectCode: 'EC-402',
    subjectName: 'Analog Electronic Circuits',
    department: 'ECE',
    semester: 4,
    resourceType: 'HANDWRITTEN',
    fileId: 'demo-file-2',
    fileName: 'EC-402-Analog-Unit1-4.md',
    fileSize: 8493465,
    mimeType: 'text/markdown',
    uploaderId: 'demo-0801ec201018',
    uploaderHandle: '0801ec201018',
    upvotes: 93,
    downvotes: 4,
    downloads: 540,
    userVote: 0,
    createdAt: '2026-10-29T14:15:00.000Z',
    demoContent: `# EC-402 Analog Circuits · Senior Handwritten Summary
Compiled by 0801ec201018

Unit 1: Small-Signal BJT & MOSFET Amplifiers
- Hybrid-pi model parameters: gm = IC / VT, r_pi = beta / gm
- Common-Emitter with emitter degeneration improves linearity and input impedance.

Unit 2: Feedback Topologies
- Voltage-Series: increases Rin, decreases Rout
- Current-Shunt: decreases Rin, increases Rout

Unit 3: Oscillators & Operational Amplifiers
- Barkhausen criterion: |A * beta| = 1, phase shift = 0 or 360 deg.`,
  },
  {
    id: 'res-it503-pyq',
    title: 'IT-503 Computer Networks Mid Sem + Solutions',
    subjectCode: 'IT-503',
    subjectName: 'Computer Networks',
    department: 'IT',
    semester: 5,
    resourceType: 'PYQ',
    examYear: 2024,
    fileId: 'demo-file-3',
    fileName: 'IT-503-MidSem-2024.md',
    fileSize: 1992294,
    mimeType: 'text/markdown',
    uploaderId: 'demo-0801it211009',
    uploaderHandle: '0801it211009',
    upvotes: 31,
    downvotes: 1,
    downloads: 187,
    userVote: 0,
    createdAt: '2026-10-14T08:40:00.000Z',
    demoContent: `# IT-503 Computer Networks · Mid Sem + Worked Solutions

Q1. Subnet 192.168.10.0/24 into 4 equal subnets.
Ans: /26 mask (255.255.255.192), 62 usable hosts per subnet:
- 192.168.10.0/26 (1–62)
- 192.168.10.64/26 (65–126)
- 192.168.10.128/26 (129–190)
- 192.168.10.192/26 (193–254)

Q2. Explain Sliding Window Go-Back-N vs Selective Repeat efficiency.`,
  },
  {
    id: 'res-me204-notes',
    title: 'ME-204 Thermodynamics Formula Sheet',
    subjectCode: 'ME-204',
    subjectName: 'Engineering Thermodynamics',
    department: 'ME',
    semester: 2,
    resourceType: 'NOTES',
    fileId: 'demo-file-4',
    fileName: 'ME-204-Formula-Sheet.md',
    fileSize: 1153433,
    mimeType: 'text/markdown',
    uploaderId: 'demo-0801me201055',
    uploaderHandle: '0801me201055',
    upvotes: 64,
    downvotes: 3,
    downloads: 421,
    userVote: 0,
    createdAt: '2026-09-21T16:10:00.000Z',
    demoContent: `# ME-204 Engineering Thermodynamics · Quick Formula Sheet

- First Law (Closed System): dQ = dU + dW
- Steady Flow Energy Equation: h1 + V1^2/2 + g*z1 + q = h2 + V2^2/2 + g*z2 + w
- Carnot Efficiency: eta = 1 - (TL / TH)
- Clausius Inequality: cyclic_integral(dQ / T) <= 0`,
  },
  {
    id: 'res-ee305-lab',
    title: 'EE-305 Electrical Machines Lab Manual',
    subjectCode: 'EE-305',
    subjectName: 'Electrical Machines I',
    department: 'EE',
    semester: 3,
    resourceType: 'LAB',
    fileId: 'demo-file-5',
    fileName: 'EE-305-Lab-Manual.md',
    fileSize: 3460300,
    mimeType: 'text/markdown',
    uploaderId: 'demo-0801ee211024',
    uploaderHandle: '0801ee211024',
    upvotes: 27,
    downvotes: 0,
    downloads: 145,
    userVote: 0,
    createdAt: '2026-09-10T11:20:00.000Z',
    demoContent: `# EE-305 Electrical Machines I · Lab Manual

Experiment 1: Open-circuit & Short-circuit test on single-phase transformer.
Experiment 2: Sumpner's back-to-back test for efficiency & regulation.
Experiment 3: Speed control of DC shunt motor using armature & field control.`,
  },
  {
    id: 'res-ce601-syllabus',
    title: 'CE-601 Structural Analysis Complete Syllabus',
    subjectCode: 'CE-601',
    subjectName: 'Structural Analysis II',
    department: 'CE',
    semester: 6,
    resourceType: 'SYLLABUS',
    fileId: 'demo-file-6',
    fileName: 'CE-601-Syllabus.md',
    fileSize: 524288,
    mimeType: 'text/markdown',
    uploaderId: 'demo-0801ce211011',
    uploaderHandle: '0801ce211011',
    upvotes: 19,
    downvotes: 1,
    downloads: 98,
    userVote: 0,
    createdAt: '2026-08-25T09:05:00.000Z',
    demoContent: `# CE-601 Structural Analysis II · Scheme & Syllabus

Unit 1: Slope Deflection & Moment Distribution Methods
Unit 2: Kani's Method & Matrix Flexibility Method
Unit 3: Stiffness Matrix Method for Frames & Trusses
Unit 4: Plastic Analysis of Steel Structures`,
  },
];
