import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { authLimiter, newsletterLimiter, orderLimiter, proofLimiter, resetLimiter, trackLimiter } from "../middleware/rateLimit.js";
import { upload } from "../middleware/upload.js";
import * as schemas from "../utils/schemas.js";
import * as products from "../controllers/products.controller.js";
import * as cart from "../controllers/cart.controller.js";
import * as orders from "../controllers/orders.controller.js";
import * as pay from "../controllers/payments.controller.js";
import * as auth from "../controllers/auth.controller.js";
import * as reviews from "../controllers/reviews.controller.js";
import * as misc from "../controllers/misc.controller.js";
import * as reset from "../controllers/passwordReset.controller.js";
import * as seo from "../controllers/seo.controller.js";

const r = Router();

r.get("/settings", misc.publicSettings);
r.post("/newsletter", newsletterLimiter, validate(schemas.newsletterSchema), misc.subscribe);

r.get("/sitemap.xml", seo.sitemap);
r.get("/products", products.listProducts);
r.get("/products/:slug", products.getProduct);
r.get("/products/:slug/reviews", reviews.listReviews);
r.post("/products/:slug/reviews", requireAuth, validate(schemas.reviewSchema), reviews.createReview);

r.post("/cart/quote", optionalAuth, validate(schemas.quoteSchema), cart.quote);
r.post("/coupons/validate", optionalAuth, validate(schemas.couponValidateSchema), cart.validateCoupon);

r.post("/orders", orderLimiter, optionalAuth, validate(schemas.orderSchema), orders.createOrder);
r.get("/orders/track", trackLimiter, validate(schemas.trackSchema, "query"), orders.trackOrder);
r.post("/orders/payment-proof", proofLimiter, upload.single("image"), validate(schemas.trackSchema), pay.sendProof);
r.get("/orders/mine", requireAuth, orders.myOrders);

r.post("/auth/register", authLimiter, validate(schemas.registerSchema), auth.register);
r.post("/auth/login", authLimiter, validate(schemas.loginSchema), auth.login);
r.post("/auth/forgot-password", resetLimiter, validate(schemas.forgotPasswordSchema), reset.forgotPassword);
r.post("/auth/reset-password", resetLimiter, validate(schemas.resetPasswordSchema), reset.resetPassword);
r.post("/auth/logout", auth.logout);
r.get("/auth/me", optionalAuth, auth.me);
r.post("/auth/password", authLimiter, requireAuth, validate(schemas.passwordSchema), auth.changePassword);
r.patch("/auth/profile", requireAuth, validate(schemas.profileSchema), auth.updateProfile);

export default r;
