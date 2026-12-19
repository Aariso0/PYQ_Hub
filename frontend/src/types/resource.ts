export const DEPARTMENTS = [
  'ALL',
  'CSE',
  'IT',
  'ECE',
  'EE',
  'ME',
  'CE',
  'IP',
  'EI',
  'BM',
  'OTHER',
] as const;

export type DepartmentFilter = (typeof DEPARTMENTS)[number];
export type Department = Exclude<DepartmentFilter, 'ALL'>;

export const RESOURCE_TYPES = [
  'ALL',
  'PYQ',
  'NOTES',
  'HANDWRITTEN',
  'LAB',
  'SYLLABUS',
] as const;

export type ResourceTypeFilter = (typeof RESOURCE_TYPES)[number];
export type ResourceType = Exclude<ResourceTypeFilter, 'ALL'>;

export const SEMESTERS = ['ALL', '1', '2', '3', '4', '5', '6', '7', '8'] as const;
export type SemesterFilter = (typeof SEMESTERS)[number];

export type SortOption = 'newest' | 'top';
export type VoteValue = -1 | 0 | 1;

export const ALLOWED_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'ppt',
  'pptx',
  'png',
  'jpg',
  'jpeg',
  'md',
  'txt',
] as const;

export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;

export interface ResourceItem {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  department: Department;
  semester: number;
  resourceType: ResourceType;
  examYear?: number;
  fileId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploaderId: string;
  uploaderHandle: string;
  upvotes: number;
  downvotes: number;

  userVote: VoteValue;
  createdAt: string;
  demoContent?: string;
  localObjectUrl?: string;
}

export interface UserSession {
  userId: string;
  email: string;
  handle: string;
  verified: boolean;
}

export interface UploadPayload {
  title: string;
  subjectCode: string;
  subjectName: string;
  department: Department;
  semester: number;
  resourceType: ResourceType;
  examYear?: number;
  file: File;
}

export interface ResourceUpdatePayload {
  title: string;
  subjectCode: string;
  subjectName: string;
  department: Department;
  semester: number;
  resourceType: ResourceType;
  examYear?: number;
  file?: File;
}
