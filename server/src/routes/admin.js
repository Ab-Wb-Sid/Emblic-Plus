import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { requireAdmin } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";
import { authLimiter } from "../middleware/rateLimit.js";
import * as schemas from "../utils/schemas.js";
import * as auth from "../controllers/auth.controller.js";
import * as pay from "../controllers/payments.controller.js";
import * as a from "../controllers/admin.controller.js";

const r = Router();

// admin login/logout are the only routes that don't need an admin session
r.post("/auth/login", authLimiter, validate(schemas.loginSchema), auth.adminLogin);
r.post("/auth/logout", auth.adminLogout);

// everything below requires a valid admin session (checked against the database on every request)
r.use(requireAdmin);

r.get("/auth/me", auth.adminMe);
r.post("/auth/password", authLimiter, validate(schemas.passwordSchema), auth.adminChangePassword);
r.get("/stats", a.stats);

r.get("/products", a.listProducts);
r.post("/products", validate(schemas.productSchema), a.createProduct);
r.get("/products/:id", a.getProduct);
r.put("/products/:id", validate(schemas.productSchema), a.updateProduct);
r.delete("/products/:id", a.deleteProduct);
r.post("/upload", upload.single("image"), a.uploadImage);

r.get("/orders", a.listOrders);
r.get("/orders/:id", a.getOrder);
r.patch("/orders/:id", validate(schemas.orderStatusSchema), a.updateOrder);
r.get("/orders/:id/screenshots", pay.listScreenshots);
r.post("/orders/:id/screenshots", upload.single("image"), pay.addScreenshot);
r.post("/orders/:id/payment-review", validate(schemas.paymentReviewSchema), pay.reviewPayment);
r.get("/screenshots/:id/image", pay.getScreenshotImage);
r.delete("/screenshots/:id", pay.deleteScreenshot);

r.get("/coupons", a.listCoupons);
r.post("/coupons", validate(schemas.couponSchema), a.createCoupon);
r.put("/coupons/:id", validate(schemas.couponSchema), a.updateCoupon);
r.delete("/coupons/:id", a.deleteCoupon);

r.get("/reviews", a.listReviews);
r.patch("/reviews/:id", validate(schemas.reviewModerationSchema), a.moderateReview);
r.delete("/reviews/:id", a.deleteReview);

r.get("/customers", a.listCustomers);
r.get("/settings", a.getSettings);
r.put("/settings", validate(schemas.settingsSchema), a.updateSettings);
r.get("/subscribers/export", a.exportSubscribers);

export default r;
