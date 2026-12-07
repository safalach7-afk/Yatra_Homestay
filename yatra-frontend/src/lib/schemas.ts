import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Enter your username"),
  password: z.string().min(1, "Enter your password"),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const reviewSchema = z.object({
  rating: z.string().regex(/^[1-5]$/, "Choose a rating"),
  comment: z.string().trim().max(2000, "Keep it under 2000 characters"),
});

export type ReviewValues = z.infer<typeof reviewSchema>;

export const homestaySchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Give your listing a title (at least 3 characters)")
    .max(200, "Keep the title under 200 characters"),
  district: z.string().trim().min(1, "Enter the district").max(100, "Too long"),
  village: z.string().trim().min(1, "Enter the village").max(100, "Too long"),
  description: z
    .string()
    .trim()
    .min(20, "Describe the stay in at least 20 characters")
    .max(5000, "Keep the description under 5000 characters"),
  price_per_night: z
    .string()
    .trim()
    .regex(/^[1-9]\d{0,8}$/, "Enter the price as a whole number of rupees"),
  max_guests: z
    .string()
    .trim()
    .regex(/^([1-9]|[1-4]\d|50)$/, "Enter a number from 1 to 50"),
  amenities: z.string().max(500, "Too long"),
});

export type HomestayValues = z.infer<typeof homestaySchema>;

/** "wifi, Hot water, wifi" -> ["wifi", "Hot water"] (no duplicates, at most 20, each under 40 characters). */
export function parseAmenities(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const item = part.trim().slice(0, 40);
    const key = item.toLowerCase();
    if (item && !seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out.slice(0, 20);
}

export const commentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Write a comment first")
    .max(2000, "Keep it under 2000 characters"),
});

export type CommentValues = z.infer<typeof commentSchema>;