import { ID, Models, Permission, Query, Role } from 'appwrite';
import { SAMPLE_RESOURCES } from '../data/sampleResources';
import {
  Department,
  ResourceItem,
  ResourceType,
  ResourceUpdatePayload,
  UploadPayload,
  UserSession,
  VoteValue,
} from '../types/resource';
import { account, appwriteConfig, databases, isAppwriteConfigured, storage } from './appwriteClient';

const DEMO_SESSION_KEY = 'pyq_hub_demo_session';
const DEMO_RESOURCES_KEY = 'pyq_hub_demo_resources';

export class SessionExpiredError extends Error {
  constructor(message = 'Session expired after 14 days of inactivity. Please verify again.') {
    super(message);
    this.name = 'SessionExpiredError';
  }
}

export function isValidSgsitsEmail(email: string): boolean {
  const parts = email.trim().toLowerCase().split('@');
  return parts.length === 2 && parts[0].length > 0 && parts[1] === 'sgsits.ac.in';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function readDemoText(file: File): Promise<string | undefined> {
  if (file.type.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
    return file.text();
  }
  return undefined;
}

function getDemoResources(): ResourceItem[] {
  const raw = localStorage.getItem(DEMO_RESOURCES_KEY);
  if (!raw) {
    localStorage.setItem(DEMO_RESOURCES_KEY, JSON.stringify(SAMPLE_RESOURCES));
    return [...SAMPLE_RESOURCES];
  }
  try {
    const parsed = JSON.parse(raw) as ResourceItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...SAMPLE_RESOURCES];
  } catch {
    return [...SAMPLE_RESOURCES];
  }
}

function saveDemoResources(items: ResourceItem[]): void {
  const serializable = items.map(({ localObjectUrl: _omit, ...rest }) => rest);
  localStorage.setItem(DEMO_RESOURCES_KEY, JSON.stringify(serializable));
}

function getDemoSession(): UserSession | null {
  const raw = localStorage.getItem(DEMO_SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
}

function setDemoSession(session: UserSession | null): void {
  if (!session) {
    localStorage.removeItem(DEMO_SESSION_KEY);
    return;
  }
  localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
}

function isUnauthorizedError(err: unknown): boolean {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return (err as { code?: number }).code === 401;
  }
  return false;
}

function mapDocToResource(doc: Models.Document, userVote: VoteValue = 0): ResourceItem {
  const record = doc as unknown as Record<string, unknown>;
  return {
    id: doc.$id,
    title: String(record.title ?? ''),
    subjectCode: String(record.subjectCode ?? ''),
    subjectName: String(record.subjectName ?? ''),
    department: (record.department as Department) ?? 'OTHER',
    semester: Number(record.semester ?? 1),
    resourceType: (record.resourceType as ResourceType) ?? 'PYQ',
    examYear: record.examYear ? Number(record.examYear) : undefined,
    fileId: String(record.fileId ?? ''),
    fileName: String(record.fileName ?? ''),
    fileSize: Number(record.fileSize ?? 0),
    mimeType: String(record.mimeType ?? 'application/pdf'),
    uploaderId: String(record.uploaderId ?? ''),
    uploaderHandle: String(record.uploaderHandle ?? 'student'),
    upvotes: Number(record.upvotes ?? 0),
    downvotes: Number(record.downvotes ?? 0),
    userVote,
    createdAt: doc.$createdAt,
  };
}

async function waitForSgsitsLabel(attempts = 8, delayMs = 450): Promise<Models.User<Models.Preferences>> {
  for (let i = 0; i < attempts; i++) {
    const user = await account.get();
    if (Array.isArray(user.labels) && user.labels.includes('sgsits')) {
      return user;
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  return account.get();
}

export const resourceService = {
  mode: isAppwriteConfigured ? ('appwrite' as const) : ('demo' as const),

  async getCurrentSession(): Promise<UserSession | null> {
    if (!isAppwriteConfigured) {
      return getDemoSession();
    }
    try {
      const user = await account.get();
      if (!isValidSgsitsEmail(user.email)) {
        return null;
      }
      return {
        userId: user.$id,
        email: user.email,
        handle: user.email.split('@')[0],
        verified: Array.isArray(user.labels) && user.labels.includes('sgsits'),
      };
    } catch {
      return null;
    }
  },

  async requestEmailOtp(email: string): Promise<{ userId: string }> {
    const normalized = email.trim().toLowerCase();
    if (!isValidSgsitsEmail(normalized)) {
      throw new Error('Only @sgsits.ac.in email addresses are permitted.');
    }
    if (!isAppwriteConfigured) {
      return { userId: `demo-${normalized.split('@')[0]}` };
    }
    const token = await account.createEmailToken(ID.unique(), normalized);
    return { userId: token.userId };
  },

  async verifyEmailOtp(userId: string, email: string, secret: string): Promise<UserSession> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\d{6}$/.test(secret.trim())) {
      throw new Error('Enter a valid 6-digit OTP.');
    }
    if (!isAppwriteConfigured) {
      const session: UserSession = {
        userId,
        email: normalizedEmail,
        handle: normalizedEmail.split('@')[0],
        verified: true,
      };
      setDemoSession(session);
      return session;
    }

    await account.createSession(userId, secret.trim());
    const user = await waitForSgsitsLabel();
    return {
      userId: user.$id,
      email: user.email,
      handle: user.email.split('@')[0],
      verified: Array.isArray(user.labels) && user.labels.includes('sgsits'),
    };
  },

  async signOut(): Promise<void> {
    if (!isAppwriteConfigured) {
      setDemoSession(null);
      return;
    }
    try {
      await account.deleteSession('current');
    } catch {
      return;
    }
  },

  async listResources(userId?: string): Promise<ResourceItem[]> {
    if (!isAppwriteConfigured) {
      return getDemoResources();
    }

    const res = await databases.listDocuments(
      appwriteConfig.databaseId,
      appwriteConfig.resourcesCollectionId,
      [Query.orderDesc('$createdAt'), Query.limit(100)]
    );

    const voteMap = new Map<string, VoteValue>();
    if (userId) {
      try {
        const votes = await databases.listDocuments(
          appwriteConfig.databaseId,
          appwriteConfig.votesCollectionId,
          [Query.equal('userId', userId), Query.limit(100)]
        );
        for (const v of votes.documents) {
          const rec = v as unknown as { resourceId?: string; value?: number };
          if (rec.resourceId && (rec.value === 1 || rec.value === -1)) {
            voteMap.set(rec.resourceId, rec.value);
          }
        }
      } catch {
        voteMap.clear();
      }
    }

    return res.documents.map((doc) => mapDocToResource(doc, voteMap.get(doc.$id) ?? 0));
  },

  async uploadResource(
    payload: UploadPayload,
    session: UserSession,
    onProgress?: (progress: number) => void
  ): Promise<ResourceItem> {
    if (!isAppwriteConfigured) {
      for (let p = 0.15; p <= 1; p += 0.17) {
        onProgress?.(Math.min(1, p));
        await new Promise((resolve) => setTimeout(resolve, 110));
      }
      const localObjectUrl = URL.createObjectURL(payload.file);
      const demoContent = await readDemoText(payload.file);
      const newItem: ResourceItem = {
        id: `res-${Date.now()}`,
        title: payload.title.trim(),
        subjectCode: payload.subjectCode.trim().toUpperCase(),
        subjectName: payload.subjectName.trim(),
        department: payload.department,
        semester: payload.semester,
        resourceType: payload.resourceType,
        examYear: payload.examYear,
        fileId: `demo-file-${Date.now()}`,
        fileName: payload.file.name,
        fileSize: payload.file.size,
        mimeType: payload.file.type || 'application/pdf',
        uploaderId: session.userId,
        uploaderHandle: session.handle,
        upvotes: 1,
        downvotes: 0,
        userVote: 1,
        createdAt: new Date().toISOString(),
        demoContent,
        localObjectUrl,
      };
      const existing = getDemoResources();
      saveDemoResources([newItem, ...existing]);
      return newItem;
    }

    try {
      const uploaded = await storage.createFile({
        bucketId: appwriteConfig.bucketId,
        fileId: ID.unique(),
        file: payload.file,
        permissions: [Permission.read(Role.any()), Permission.delete(Role.user(session.userId))],
        onProgress: (progress) => {
          if (progress.progress) {
            onProgress?.(progress.progress / 100);
          }
        },
      });

      const doc = await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.resourcesCollectionId,
        ID.unique(),
        {
          title: payload.title.trim(),
          subjectCode: payload.subjectCode.trim().toUpperCase(),
          subjectName: payload.subjectName.trim(),
          department: payload.department,
          semester: payload.semester,
          resourceType: payload.resourceType,
          examYear: payload.examYear ?? null,
          fileId: uploaded.$id,
          fileName: payload.file.name,
          fileSize: payload.file.size,
          mimeType: payload.file.type || 'application/pdf',
          uploaderId: session.userId,
          uploaderHandle: session.handle,
          upvotes: 0,
          downvotes: 0,
        },
        [
          Permission.read(Role.any()),
          Permission.update(Role.user(session.userId)),
          Permission.delete(Role.user(session.userId)),
        ]
      );

      return mapDocToResource(doc, 0);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        throw new SessionExpiredError();
      }
      throw err;
    }
  },

  async updateResource(
    item: ResourceItem,
    payload: ResourceUpdatePayload,
    session: UserSession,
    onProgress?: (progress: number) => void
  ): Promise<ResourceItem> {
    if (!isAppwriteConfigured) {
      for (let p = 0.15; p <= 1; p += 0.17) {
        onProgress?.(Math.min(1, p));
        await new Promise((resolve) => setTimeout(resolve, 110));
      }
      let localObjectUrl = item.localObjectUrl;
      let demoContent = item.demoContent;
      let fileId = item.fileId;
      let fileName = item.fileName;
      let fileSize = item.fileSize;
      let mimeType = item.mimeType;
      if (payload.file) {
        if (item.localObjectUrl) URL.revokeObjectURL(item.localObjectUrl);
        localObjectUrl = URL.createObjectURL(payload.file);
        demoContent = await readDemoText(payload.file);
        fileId = `demo-file-${Date.now()}`;
        fileName = payload.file.name;
        fileSize = payload.file.size;
        mimeType = payload.file.type || 'application/pdf';
      }
      const updated: ResourceItem = {
        ...item,
        title: payload.title.trim(),
        subjectCode: payload.subjectCode.trim().toUpperCase(),
        subjectName: payload.subjectName.trim(),
        department: payload.department,
        semester: payload.semester,
        resourceType: payload.resourceType,
        examYear: payload.examYear,
        fileId,
        fileName,
        fileSize,
        mimeType,
        demoContent,
        localObjectUrl,
      };
      const all = getDemoResources().map((entry) => (entry.id === item.id ? updated : entry));
      saveDemoResources(all);
      return updated;
    }

    try {
      const replacement = payload.file;
      let newFile: Models.File | null = null;
      if (replacement) {
        newFile = await storage.createFile({
          bucketId: appwriteConfig.bucketId,
          fileId: ID.unique(),
          file: replacement,
          permissions: [Permission.read(Role.any()), Permission.delete(Role.user(session.userId))],
          onProgress: (progress) => {
            if (progress.progress) {
              onProgress?.(progress.progress / 100);
            }
          },
        });
      }

      let doc: Models.DefaultDocument;
      try {
        doc = await databases.updateDocument(
          appwriteConfig.databaseId,
          appwriteConfig.resourcesCollectionId,
          item.id,
          {
            title: payload.title.trim(),
            subjectCode: payload.subjectCode.trim().toUpperCase(),
            subjectName: payload.subjectName.trim(),
            department: payload.department,
            semester: payload.semester,
            resourceType: payload.resourceType,
            examYear: payload.examYear ?? null,
            ...(newFile && replacement
              ? {
                  fileId: newFile.$id,
                  fileName: replacement.name,
                  fileSize: replacement.size,
                  mimeType: replacement.type || 'application/pdf',
                }
              : {}),
          }
        );
      } catch (err) {
        if (newFile) {
          try {
            await storage.deleteFile(appwriteConfig.bucketId, newFile.$id);
          } catch {
          }
        }
        throw err;
      }

      if (newFile) {
        try {
          await storage.deleteFile(appwriteConfig.bucketId, item.fileId);
        } catch {
        }
      }

      return mapDocToResource(doc, item.userVote);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        throw new SessionExpiredError();
      }
      throw err;
    }
  },

  async castVote(
    item: ResourceItem,
    nextValue: -1 | 1,
    session: UserSession
  ): Promise<{ upvotes: number; downvotes: number; userVote: VoteValue }> {
    const resolvedVote: VoteValue = item.userVote === nextValue ? 0 : nextValue;
    let upvotes = item.upvotes;
    let downvotes = item.downvotes;

    if (item.userVote === 1) upvotes = Math.max(0, upvotes - 1);
    if (item.userVote === -1) downvotes = Math.max(0, downvotes - 1);
    if (resolvedVote === 1) upvotes += 1;
    if (resolvedVote === -1) downvotes += 1;

    if (!isAppwriteConfigured) {
      const all = getDemoResources().map((entry) =>
        entry.id === item.id
          ? { ...entry, upvotes, downvotes, userVote: resolvedVote }
          : entry
      );
      saveDemoResources(all);
      return { upvotes, downvotes, userVote: resolvedVote };
    }

    try {
      const existing = await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.votesCollectionId,
        [Query.equal('resourceId', item.id), Query.equal('userId', session.userId), Query.limit(1)]
      );

      if (existing.documents.length > 0) {
        const voteDoc = existing.documents[0];
        if (resolvedVote === 0) {
          await databases.deleteDocument(
            appwriteConfig.databaseId,
            appwriteConfig.votesCollectionId,
            voteDoc.$id
          );
        } else {
          await databases.updateDocument(
            appwriteConfig.databaseId,
            appwriteConfig.votesCollectionId,
            voteDoc.$id,
            { value: resolvedVote }
          );
        }
      } else if (resolvedVote !== 0) {
        await databases.createDocument(
          appwriteConfig.databaseId,
          appwriteConfig.votesCollectionId,
          ID.unique(),
          {
            resourceId: item.id,
            userId: session.userId,
            value: resolvedVote,
          },
          [
            Permission.read(Role.any()),
            Permission.update(Role.user(session.userId)),
            Permission.delete(Role.user(session.userId)),
          ]
        );
      }

      return { upvotes, downvotes, userVote: resolvedVote };
    } catch (err) {
      if (isUnauthorizedError(err)) {
        throw new SessionExpiredError();
      }
      throw err;
    }
  },

  async deleteResource(item: ResourceItem): Promise<void> {
    if (!isAppwriteConfigured) {
      const remaining = getDemoResources().filter((entry) => entry.id !== item.id);
      saveDemoResources(remaining);
      return;
    }
    try {
      await databases.deleteDocument(
        appwriteConfig.databaseId,
        appwriteConfig.resourcesCollectionId,
        item.id
      );
      await storage.deleteFile(appwriteConfig.bucketId, item.fileId);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        throw new SessionExpiredError();
      }
      throw err;
    }
  },

  getPreviewUrl(item: ResourceItem): string | null {
    if (!isAppwriteConfigured) {
      return item.localObjectUrl ?? null;
    }
    return storage.getFileView(appwriteConfig.bucketId, item.fileId);
  },

  async downloadResource(
    item: ResourceItem,
    onProgress?: (progress: number) => void
  ): Promise<void> {
    if (!isAppwriteConfigured) {
      for (let p = 0.2; p <= 1; p += 0.2) {
        onProgress?.(Math.min(1, p));
        await new Promise((resolve) => setTimeout(resolve, 110));
      }
      const href =
        item.localObjectUrl ||
        URL.createObjectURL(
          new Blob(
            [
              item.demoContent ??
                `${item.title}\nSubject: ${item.subjectCode} - ${item.subjectName}\nDepartment: ${item.department} · Semester ${item.semester}`,
            ],
            { type: item.mimeType || 'text/markdown' }
          )
        );
      const link = document.createElement('a');
      link.href = href;
      link.download = item.fileName || `${item.subjectCode}.md`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      if (!item.localObjectUrl) {
        URL.revokeObjectURL(href);
      }

      return;
    }

    onProgress?.(0.5);
    const url = storage.getFileDownload(appwriteConfig.bucketId, item.fileId);
    const link = document.createElement('a');
    link.href = url;
    link.download = item.fileName;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    onProgress?.(1);
  },
};
