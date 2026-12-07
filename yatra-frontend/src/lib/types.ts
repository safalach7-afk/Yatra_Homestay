export type Role = "guest" | "host" | "staff";

export type Paginated<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export type Me = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  phone: string;
  avatar: string | null;
};


export type HomestayImage = { id: number; image: string; caption: string; order: number };

export type HomestaySummary = {
  id: number;
  title: string;
  slug: string;
  district: string;
  village: string;
  price_per_night: number;
  max_guests: number;
  cover_image: string | null;
  avg_rating: number | null;
  review_count: number;
};

export type HomestayDetail = HomestaySummary & {
  description: string;
  amenities: string[];
  host_name: string;
  images: HomestayImage[];
  created_at: string;
};

export type Review = {
  id: number;
  rating: number;
  comment: string;
  guest_name: string;
  created_at: string;
};

export type Availability = {
  month: string;
  booked_dates: string[];
  blocked_dates: string[];
  unavailable_dates: string[];
};

export type Quote = {
  nights: number;
  price_per_night: number;
  total_price: number;
  available: boolean;
};


export type BookingStatus = "pending" | "confirmed" | "rejected" | "cancelled" | "completed";

export type Booking = {
  id: number;
  homestay: string; // slug
  homestay_title: string;
  check_in: string;
  check_out: string;
  nights: number;
  guests: number;
  total_price: number;
  status: BookingStatus;
  note: string;
  created_at: string;
  can_cancel: boolean;
  can_review: boolean;
};


export type HostHomestay = {
  id: number;
  title: string;
  slug: string;
  district: string;
  village: string;
  description: string;
  price_per_night: number;
  max_guests: number;
  amenities: string[];
  is_active: boolean;
  created_at: string;
  images: HomestayImage[];
};

export type BlockedDate = { id: number; date: string; reason: string };

export type HostBooking = {
  id: number;
  homestay: string; // slug
  homestay_title: string;
  guest_name: string;
  guest_phone: string;
  check_in: string;
  check_out: string;
  nights: number;
  guests: number;
  total_price: number;
  status: BookingStatus;
  note: string;
  created_at: string;
};

export type PostSummary = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  cover_image: string | null;
  category: string;
  author_name: string;
  published_at: string;
};

export type FeaturedStay = {
  slug: string;
  title: string;
  district: string;
  village: string;
  price_per_night: number;
  cover_image: string | null;
};

export type PostDetail = PostSummary & {
  body: string;
  featured_stay: FeaturedStay | null;
};

export type PostComment = { id: number; body: string; user_name: string; created_at: string };