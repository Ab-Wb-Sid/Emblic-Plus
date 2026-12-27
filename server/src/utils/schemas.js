import { z } from "zod";

export const CITIES = [
  "Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan",
  "Peshawar", "Quetta", "Sialkot", "Hyderabad", "Other"
];

const phone = z.string().trim().regex(/^(\+92|0)3[0-9]{2}-?[0-9]{7}$/, "Enter a valid mobile number, e.g. 0300-1234567");
const optionalText = (max = 300) => z.string().trim().max(max).optional().default("");

export const quoteSchema = z.object({
  items: z.array(z.object({ slug: z.string().trim().min(1), qty: z.coerce.number().int().min(1).max(20) })).max(30),
  couponCode: z.string().trim().max(40).optional().nullable()
});

export const couponValidateSchema = z.object({
  code: z.string().trim().min(1).max(40),
  items: quoteSchema.shape.items
});

export const orderSchema = z.object({
  items: z.array(z.object({ slug: z.string().trim().min(1), qty: z.coerce.number().int().min(1).max(20) })).min(1, "Your cart is empty").max(30),
  couponCode: z.string().trim().max(40).optional().nullable(),
  customer: z.object({
    firstName: z.string().trim().min(1, "Please enter your first name").max(50),
    lastName: z.string().trim().min(1, "Please enter your last name").max(50),
    phone,
    email: z.union([z.literal(""), z.string().trim().email("Enter a valid email")]).optional().default("")
  }),
  shipping: z.object({
    address: z.string().trim().min(5, "Please enter your address").max(200),
    city: z.enum(CITIES, { errorMap: () => ({ message: "Please choose your city" }) }),
    postal: optionalText(12),
    notes: optionalText(300)
  }),
  paymentMethod: z.enum(["cod", "bank"]).default("cod")
});

export const trackSchema = z.object({
  orderNumber: z.string().trim().min(3).max(20),
  phone: z.string().trim().min(7).max(20)
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().email("Enter a valid email").toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
  phone: z.union([z.literal(""), phone]).optional().default("")
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email").toLowerCase(),
  password: z.string().min(1, "Enter your password").max(100)
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.union([z.literal(""), phone]).optional(),
  address: z.object({
    address: z.string().trim().max(200).default(""),
    city: z.string().trim().max(40).default(""),
    postal: z.string().trim().max(12).default("")
  }).optional()
});

export const newsletterSchema = z.object({ email: z.string().trim().email("Enter a valid email").toLowerCase() });

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(600).optional().default("")
});

/* ---------- admin ---------- */
const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const productSchema = z.object({
  slug: z.string().trim().optional().transform((v) => (v ? slugify(v) : undefined)),
  name: z.string().trim().min(2).max(120),
  size: z.string().trim().max(60).optional().default(""),
  category: z.enum(["single", "bundle", "gift"]),
  price: z.coerce.number().min(0),
  oldPrice: z.coerce.number().min(0).nullable().optional().transform((v) => v || null),
  images: z.array(z.string().trim().min(1)).max(8).default([]),
  tag: z.string().trim().max(30).optional().default(""),
  short: z.string().trim().max(200).optional().default(""),
  description: z.string().trim().max(2000).optional().default(""),
  details: z.array(z.string().trim().min(1).max(120)).max(12).default([]),
  stock: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0)
}).transform((p) => ({ ...p, slug: p.slug || slugify(p.name) }));

export const orderStatusSchema = z.object({
  status: z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled"]).optional(),
  paymentStatus: z.enum(["pending", "paid"]).optional(),
  note: z.string().trim().max(200).optional().default("")
});

export const paymentReviewSchema = z
  .object({ approve: z.boolean(), reason: z.string().trim().max(200).optional().default("") })
  .refine((v) => v.approve || v.reason, { path: ["reason"], message: "Write a short reason so the customer knows what to fix" });

export const couponSchema = z.object({
  code: z.string().trim().min(3).max(30).transform((s) => s.toUpperCase()),
  type: z.enum(["percent", "fixed"]).default("percent"),
  value: z.coerce.number().min(0),
  minSubtotal: z.coerce.number().min(0).default(0),
  expiresAt: z.union([z.literal(""), z.string(), z.null()]).optional().transform((v) => (v ? new Date(v) : null)),
  usageLimit: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true)
}).refine((c) => c.type !== "percent" || c.value <= 100, { message: "Percent must be 100 or less", path: ["value"] });

export const settingsSchema = z.object({
  shippingFee: z.coerce.number().min(0),
  freeShippingAt: z.coerce.number().min(0),
  lowStockThreshold: z.coerce.number().int().min(0),
  whatsapp: z.string().trim().transform((s) => s.replace(/\D/g, "")).default(""),
  contactEmail: z.union([z.literal(""), z.string().trim().email()]).default(""),
  bank: z.object({
    bankName: z.string().trim().default(""),
    accountTitle: z.string().trim().default(""),
    accountNumber: z.string().trim().default(""),
    iban: z.string().trim().default(""),
    jazzcash: z.string().trim().default(""),
    easypaisa: z.string().trim().default("")
  }).default({})
});

export const reviewModerationSchema = z.object({ status: z.enum(["pending", "approved", "rejected"]) });

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(100),
  newPassword: z.string().min(8, "Password must be at least 8 characters").max(100)
}).refine((p) => p.newPassword !== p.currentPassword, { message: "Choose a different password", path: ["newPassword"] });

export const forgotPasswordSchema = z.object({ email: z.string().trim().email("Enter a valid email").toLowerCase() });

export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, "This link is invalid or has expired."),
  password: z.string().min(8, "Password must be at least 8 characters").max(100)
});
