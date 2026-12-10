export type Role = 'user' | 'admin';
export type ItemKind = 'lost' | 'found';
export type ItemStatus = 'pending' | 'approved' | 'rejected' | 'returned';
export type Holder = 'finder' | 'police' | 'business';

export type Profile = {
  id: string;
  full_name: string;
  city: string | null;
  role: Role;
  is_blocked: boolean;
  created_at: string;
};

export type Item = {
  id: number;
  owner_id: string;
  kind: ItemKind;
  title: string;
  category: string;
  description: string;
  city: string;
  location_text: string | null;
  happened_at: string | null;
  photos: string[];
  current_holder: Holder | null;
  verification_question: string | null;
  hide_personal_details: boolean;
  status: ItemStatus;
  created_at: string;
  owner?: { full_name: string } | null;
};

export type NewItem = Pick<
  Item,
  | 'kind'
  | 'title'
  | 'category'
  | 'description'
  | 'city'
  | 'location_text'
  | 'happened_at'
  | 'current_holder'
  | 'verification_question'
  | 'hide_personal_details'
>;

export type Report = {
  id: number;
  item_id: number;
  reporter_id: string;
  reason: string;
  comment: string | null;
  status: 'open' | 'closed';
  created_at: string;
  item?: { title: string; kind: ItemKind } | null;
};

export type AdminStats = { pending: number; openReports: number; live: number; returned: number };
