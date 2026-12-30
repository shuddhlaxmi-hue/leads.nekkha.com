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

export function nexamineCol(): Collection<Member> {
  return client().db().collection<Member>('nexamine_members');
}

export function nexamarketCol(): Collection<Member> {
  return client().db().collection<Member>('nexamarket_members');
}

// Two dedicated collections — NexaMineMembers (static xlsx import) and
// NexaMarketMembers (6h API sync). Docs keep the Member shape so every
// filter/sort/modal/tree works unchanged; nexamarket docs also carry
// nexa_* / fiat_* / wd_* extras + an embedded `orders` history array.
export function colFor(dataset?: DatasetId): Collection<Member> {
  return dataset === 'nexamarket' ? nexamarketCol() : nexamineCol();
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
  age_years?: number | null;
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

  // ---- optional nexamarket extras (absent on nexamine docs) ----
  region?: string | null;
  city?: string | null;
  username?: string | null;
  referral_code?: string | null;
  wallet_address?: string | null;
  blocked?: boolean;
  onboarded?: boolean;
  in_nexamine?: boolean;
  in_nexamarket?: boolean;
  total_orders?: number;
  paid_orders?: number;
  rejected_orders?: number;
  bought_inr_cents?: number;
  bought_npr_cents?: number;
  bought_usdt_cents?: number;
  bought_usdc_cents?: number;
  turnover_usdt_cents?: number;
  turnover_npr_cents?: number;
  directs_turnover_usdt_cents?: number;
  directs_turnover_npr_cents?: number;
  direct_bought_npr_cents?: number;
  direct_bought_usdt_cents?: number;
  network_bought_npr_cents?: number;
  network_bought_usdt_cents?: number;
  nexa_bought?: number;
  nexa_total?: number;
  nexa_income_paid?: number;
  nexa_income_pending?: number;
  subscription_nexa?: number;
  fiat_income_inr_cents?: number;
  fiat_income_npr_cents?: number;
  fiat_withdrawn_inr_cents?: number;
  fiat_withdrawn_npr_cents?: number;
  fiat_balance_inr_cents?: number;
  fiat_balance_npr_cents?: number;
  wd_requests?: number;
  wd_requested_cents?: number;
  wd_pending_count?: number;
  wd_pending_cents?: number;
  wd_released_cents?: number;
  wd_rejected_cents?: number;
  direct_paid_orders?: number;
  direct_inactive?: number;
  direct_nexa_bought?: number;
  direct_fiat_income_inr_cents?: number;
  direct_nexa_income?: number;
  network_paid_orders?: number;
  network_inactive?: number;
  network_nexa_bought?: number;
  network_fiat_income_inr_cents?: number;
  network_nexa_income?: number;
  earns_no_buy?: boolean;
  bought_no_referral?: boolean;
  powerup_level?: number;
  powerup_dro_count?: number;
  powerup_nro_count?: number;
  is_merchant?: boolean;
  merchant_status?: string | null;
  first_order_at?: Date | null;
  last_order_at?: Date | null;
  last_paid_order_at?: Date | null;
  orders?: {
    id: string;
    at: Date | null;
    amount: number;
    currency: string;
    nexa: number;
    status: string;
    paid: boolean;
    payment_type: string;
  }[];
};

export const DATASETS = [
  { id: 'nexamine', label: 'NexaMine Hacked Data' },
  { id: 'nexamarket', label: 'NexaMarket' },
] as const;

export type DatasetId = (typeof DATASETS)[number]['id'];

export function getDataset(id?: string): DatasetId {
  return DATASETS.some((d) => d.id === id) ? (id as DatasetId) : 'nexamine';
}
