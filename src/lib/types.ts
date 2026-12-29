export type Role = 'user' | 'admin';
export type ItemKind = 'lost' | 'found';
export type ItemStatus = 'pending' | 'approved' | 'rejected' | 'returned' | 'closed';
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
  lat: number | null;
  lng: number | null;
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
  | 'lat'
  | 'lng'
  | 'happened_at'
  | 'photos'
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
  /** the reporter shared their chat about the post with the team */
  share_chat?: boolean;
  conversation_id?: number | null;
  /** set when a person in a chat was reported (not the post) */
  reported_user_id?: string | null;
  reported?: { full_name: string } | null;
  item?: { title: string; kind: ItemKind; status?: ItemStatus; photos?: string[]; owner_id?: string; category?: string } | null;
  reporter?: { full_name: string } | null;
};

/** Admin view of an account: the profile plus sign-in details from auth. */
export type AdminUser = Profile & { email: string | null; last_sign_in_at: string | null };
export type AdminUserInput = { full_name: string; city: string | null; role: Role };

export type AdminStats = { pending: number; openReports: number; live: number; returned: number };

export type ConversationSummary = {
  id: number;
  item_id: number;
  item_title: string;
  item_kind: ItemKind | null;
  i_am_owner: boolean;
  other_id: string;
  other_name: string;
  last_body: string | null;
  last_sender: string | null;
  last_at: string;
  unread: number;
  /** when the other person last read this chat (for "Lexuar") */
  other_read_at: string;
  /** when the other person's app last received this chat (for "Dorëzuar") */
  other_delivered_at: string;
  /** state of the latest answers sent in this chat (null: none yet) */
  claim_status?: 'pending' | 'accepted' | 'rejected' | null;
};

export type Message = {
  id: number;
  conversation_id: number;
  sender_id: string;
  body: string;
  created_at: string;
};

/** Demo-store shape of a conversation row. */
export type ConversationRow = {
  id: number;
  item_id: number;
  user_a: string; // the post's owner
  user_b: string; // the person who wrote
  a_read_at: string;
  b_read_at: string;
  a_delivered_at: string;
  b_delivered_at: string;
  last_message_at: string;
};

export type SupportTopic = 'post' | 'money' | 'account' | 'other';
export type SupportRequest = {
  id: number;
  user_id: string;
  topic: SupportTopic;
  message: string;
  status: 'open' | 'answered' | 'closed';
  admin_reply: string | null;
  answered_at: string | null;
  created_at: string;
  user?: { full_name: string } | null;
};

export type ClaimPart = 'answer' | 'where' | 'when';

export type Claim = {
  id: number;
  item_id: number;
  conversation_id: number;
  claimant_id: string;
  /** answer to the finder's question */
  answer: string;
  /** where they lost it */
  answer_where: string | null;
  /** when they lost it */
  answer_when: string | null;
  /** when rejected: which answers didn't match ('answer' | 'where' | 'when') */
  wrong_parts?: ClaimPart[] | null;
  /** when rejected: the owner's short note */
  reject_note?: string | null;
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  decided_at: string | null;
  created_at: string;
};
