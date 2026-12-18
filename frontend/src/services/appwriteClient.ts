import { Account, Client, Databases, Storage } from 'appwrite';

const endpoint = (import.meta.env.VITE_APPWRITE_ENDPOINT as string | undefined)?.trim() || '';
const projectId = (import.meta.env.VITE_APPWRITE_PROJECT_ID as string | undefined)?.trim() || '';

export const appwriteConfig = {
  endpoint,
  projectId,
  databaseId:
    (import.meta.env.VITE_APPWRITE_DATABASE_ID as string | undefined)?.trim() || 'pyq_hub_db',
  resourcesCollectionId:
    (import.meta.env.VITE_APPWRITE_RESOURCES_COLLECTION_ID as string | undefined)?.trim() ||
    'resources',
  votesCollectionId:
    (import.meta.env.VITE_APPWRITE_VOTES_COLLECTION_ID as string | undefined)?.trim() || 'votes',
  bucketId:
    (import.meta.env.VITE_APPWRITE_BUCKET_ID as string | undefined)?.trim() || 'pyq_files',
};

export const isAppwriteConfigured = Boolean(endpoint && projectId);

const client = new Client();
if (isAppwriteConfigured) {
  client.setEndpoint(endpoint).setProject(projectId);
}

export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);
