import { MongoClient, type Collection } from 'mongodb';

const URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/leads_nekkha';

declare global {
  // eslint-disable-next-line no-var
  var __mongo: MongoClient | undefined;
}

function client(): MongoClient {
  if (!global.__mongo) {
    global.__mongo = new MongoClient(URI, { maxPoolSize: 10 });
  }
  return global.__mongo;
}

export function membersCol(): Collection<Member> {
  return client().db().collection<Member>('members');
}

export type Member = {
  _id: string;
  dataset: string;
  name: string;
  country: string;
  mobile: string;
  email: string | null;
  registered_at: Date | null;
  activated_at: Date | null;
  investment_cents: number;
  turnover_cents: number;
  net_gain_cents: number;
  parent_id: string | null;
  root_id: string;
  ancestor_ids: string[];
  depth: number;
  direct_count: number;
  network_size: number;
  subtree_depth: number;
  direct_investors: number;
  indirect_investors: number;
  direct_investment_cents: number;
  indirect_investment_cents: number;
  network_investment_cents: number;
  directs_turnover_cents: number;
  direct_earners: number;
  network_earners: number;
};

export const DATASETS = [
  { id: 'nexamine', label: 'NexaMine Hacked Data' },
  { id: 'nexamarket', label: 'NexaMarket' },
] as const;

export type DatasetId = (typeof DATASETS)[number]['id'];

export function getDataset(id?: string): DatasetId {
  return DATASETS.some((d) => d.id === id) ? (id as DatasetId) : 'nexamine';
}
